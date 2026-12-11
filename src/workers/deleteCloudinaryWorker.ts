import { Worker } from "bullmq";
import { deleteImageFromCloudinary } from "../lib/cloudinary";
import { bullmqConnection } from "../lib/redis";
import { logger } from "../lib/logger";
import {
    markBackgroundJobCompleted,
    markBackgroundJobFailed,
    markBackgroundJobProcessing
} from "../repositories/backgroundJob.repository";


const DELETE_CLOUDINARY_JOB = 'delete-cloudinary-image';
const QUEUE_NAME = 'cloudinary-image';

type imageJobData ={
    jobId:string
    publicId:string
}

export const deleteCloudinaryimageWorker = new Worker<imageJobData>(
    QUEUE_NAME,
    async (job) => {
        if(job.name !== DELETE_CLOUDINARY_JOB){
            return ;
        }
        const { jobId, publicId } = job.data;
        await markBackgroundJobProcessing(jobId);
        try {
            await deleteImageFromCloudinary(publicId);
            await markBackgroundJobCompleted(jobId);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            const maxAttempts = job.opts.attempts ?? 1;
            const willRetry = job.attemptsMade + 1 < maxAttempts;
            await markBackgroundJobFailed(jobId, message, willRetry);
            throw error;
        }
    },{
        connection:bullmqConnection
    }
)

deleteCloudinaryimageWorker.on('completed',(job)=>{
    logger.info(`Job ${job.id} completed successfully`);
})
deleteCloudinaryimageWorker.on('failed',(job,err)=>{
    logger.error(`Job ${job?.id} failed with error: ${err.message}`);
})
logger.info('Delete cloudinary image worker started');