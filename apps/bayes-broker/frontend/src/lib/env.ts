import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  BACKEND_URL: z.url().default("http://localhost:8000"),
  // Identity sent to the backend's dev_header auth plugin. Development only.
  DEV_USER_ID: z.uuid(),
});

export const serverEnv = serverEnvSchema.parse({
  BACKEND_URL: process.env.BACKEND_URL,
  DEV_USER_ID: process.env.DEV_USER_ID,
});
