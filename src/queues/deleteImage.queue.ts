import { Queue } from "bullmq";
import { bullmqConnection } from "../lib/redis";
import { logger } from "../lib/logger";
import { markBackgroundJobFailed } from "../repositories/backgroundJob.repository";
type imageJobData ={
    jobId:string
    publicId:string
}
const QUEUE_NAME = 'cloudinary-image';
const DELETE_CLOUDINARY_JOB = 'delete-cloudinary-image';

export const QueueForImageJob = new Queue<imageJobData>(QUEUE_NAME,{
    connection:bullmqConnection
})

export async function deleteImageJob(jobId: string, publicId: string): Promise<void> {
    const jobData:imageJobData = {
        jobId,
        publicId
    }
    try {
        await QueueForImageJob.add(DELETE_CLOUDINARY_JOB,jobData,{
            attempts:3,
            backoff:{
                type:'exponential',
                delay:3000
            },
            removeOnComplete:true,
            removeOnFail:false
        })
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        try {
            await markBackgroundJobFailed(jobId, message, false);
        } catch (statusError) {
            logger.error({ err: statusError, jobId }, "Failed to update background job status after enqueue failure");
        }
        throw error;
    }
}
