import { pool } from "../lib/db";
import { Banner } from "../types/banner";


export async function InsertBannerIntoDb(
    secureUrl:string,
    publicUrl:string
):Promise<Banner>{
    const result = await pool.query<Banner>(
        `
        INSERT INTO banners(image_url, cloudinary_url)
        VALUES ($1,$2) 
        RETURNING id,image_url,cloudinary_url,created_at,updated_at
        `,[secureUrl,publicUrl]
    )
    return result.rows[0];
}

export async function GetAllUrl():Promise<Banner[]>{
    const result = await pool.query<Banner>(
        `
        SELECT id,image_url,cloudinary_url,created_at,updated_at
        FROM banners

        `
    )
    return result.rows ;
}

export async function DeleteBannerAndRegisterJob(
    bannerId:string,
    jobType:string
):Promise<{alreadyRegistered:boolean; cloudinaryPublicId:string | null}>{
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const existingJob = await client.query(
            'SELECT job_id FROM background_jobs WHERE job_id = $1 FOR UPDATE',
            [bannerId]
        );
        if(existingJob.rowCount === 1){
            await client.query('COMMIT');
            return {alreadyRegistered:true, cloudinaryPublicId:null};
        }

        const deletedBanner = await client.query<{cloudinary_url:string}>(
            `
            DELETE FROM banners
            WHERE id = $1
            RETURNING cloudinary_url
            `,
            [bannerId]
        );
        if(deletedBanner.rowCount !== 1){
            const registeredAfterDelete = await client.query(
                'SELECT job_id FROM background_jobs WHERE job_id = $1',
                [bannerId]
            );
            await client.query('COMMIT');
            return {
                alreadyRegistered:registeredAfterDelete.rowCount === 1,
                cloudinaryPublicId:null
            };
        }

        await client.query(
            `
            INSERT INTO background_jobs (job_id, job_type)
            VALUES ($1, $2)
            `,
            [bannerId, jobType]
        );
        await client.query('COMMIT');
        return {
            alreadyRegistered:false,
            cloudinaryPublicId:deletedBanner.rows[0].cloudinary_url
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}