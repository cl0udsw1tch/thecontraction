import { z } from "zod";

/** `POST /api/session`: logs the owner in. */
export const logInSchema = z.strictObject({ password: z.string().min(1).max(200) });

/** Answer to `GET /api/session`. */
export const sessionSchema = z.object({ isOwner: z.boolean() });
