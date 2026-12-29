import { z } from "zod";

export const checkStatusSchema = z.enum(["ok", "down"]);
export type CheckStatus = z.infer<typeof checkStatusSchema>;

/** Response of `GET /api/health`. `status` is "ok" only when every check is ok. */
export const healthResponseSchema = z.object({
  status: checkStatusSchema,
  checks: z.object({
    database: checkStatusSchema,
    paperEditor: checkStatusSchema,
  }),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
