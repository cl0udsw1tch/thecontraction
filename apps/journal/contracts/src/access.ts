import { z } from "zod";

/** Answer to `GET /api/session`. */
export const sessionSchema = z.object({ isOwner: z.boolean() });
