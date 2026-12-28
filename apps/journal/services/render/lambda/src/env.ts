import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string(),
  JOURNAL_RENDER_OUTPUT_S3_NAME: z.string().optional(),
  JOURNAL_RENDER_OUTPUT_DIR: z.string().optional(), // if set, write HTML to local disk (dev)
  AWS_REGION: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_SESSION_TOKEN: z.string().optional(),
}).superRefine((val, ctx) => {
  if (!val.JOURNAL_RENDER_OUTPUT_DIR && !val.JOURNAL_RENDER_OUTPUT_S3_NAME) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Set JOURNAL_RENDER_OUTPUT_DIR (local) or JOURNAL_RENDER_OUTPUT_S3_NAME (S3)',
      path: ['JOURNAL_RENDER_OUTPUT_S3_NAME'],
    });
  }
});

export const env = envSchema.parse(process.env);
