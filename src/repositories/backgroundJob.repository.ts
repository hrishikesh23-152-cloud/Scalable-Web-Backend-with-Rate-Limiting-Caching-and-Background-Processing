import { pool } from "../lib/db";

export async function markBackgroundJobProcessing(jobId: string): Promise<void> {
    const result = await pool.query(
        `
        UPDATE background_jobs
        SET status = 'PROCESSING',
            attempts = attempts + 1,
            updated_at = NOW()
        WHERE job_id = $1
        `,
        [jobId]
    );
    ensureJobUpdated(result.rowCount, jobId);
}

export async function markBackgroundJobCompleted(jobId: string): Promise<void> {
    const result = await pool.query(
        `
        UPDATE background_jobs
        SET status = 'COMPLETED',
            last_error = NULL,
            updated_at = NOW(),
            completed_at = NOW()
        WHERE job_id = $1
        `,
        [jobId]
    );
    ensureJobUpdated(result.rowCount, jobId);
}

export async function markBackgroundJobFailed(
    jobId: string,
    error: string,
    willRetry: boolean
): Promise<void> {
    const result = await pool.query(
        `
        UPDATE background_jobs
        SET status = $2,
            last_error = $3,
            updated_at = NOW()
        WHERE job_id = $1
        `,
        [jobId, willRetry ? "QUEUED" : "FAILED", error]
    );
    ensureJobUpdated(result.rowCount, jobId);
}

function ensureJobUpdated(rowCount: number | null, jobId: string): void {
    if (rowCount !== 1) {
        throw new Error(`Background job ${jobId} was not found`);
    }
}
