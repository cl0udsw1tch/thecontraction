import { z } from 'zod';

const envSchema = z.object({
    AWS_REGION: z.string(),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_SESSION_TOKEN: z.string().optional(),
    // HTTP endpoint (local dev server or prod Lambda Function URL)
    TC_RENDER_ENDPOINT: z.string().url(),
    S3_BUCKET_NAME: z.string().optional(),
    // Local dev: read rendered HTML from this folder instead of S3
    TC_RENDER_OUTPUT_DIR: z.string().optional(),
    JWT_SECRET: z.string(),
    DATABASE_URL: z.string(),
    NODE_ENV: z.string(),
    TC_API_PORT: z.coerce.number().int(),
}).refine((v) => v.TC_RENDER_OUTPUT_DIR || v.S3_BUCKET_NAME, {
    message: 'Set TC_RENDER_OUTPUT_DIR (local) or S3_BUCKET_NAME',
    path: ['S3_BUCKET_NAME'],
});

export const env = envSchema.parse(process.env);
