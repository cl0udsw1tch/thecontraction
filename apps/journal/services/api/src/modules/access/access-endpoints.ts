import type { IdentifyCaller } from "@thecontraction/auth/api";
import { Router, type RequestHandler } from "express";
import { ApiError } from "../../errors.js";

const unavailable = (error: unknown) => {
  console.error("A login can't be checked:", error);
  return new ApiError(503, "login_unavailable");
};

/** Put in front of everything that only the owner may do. */
export const requireOwner =
  (identify: IdentifyCaller): RequestHandler =>
  async (request, response, next) => {
    const caller = await identify(request.headers.authorization).catch((error: unknown) => {
      throw unavailable(error);
    });
    if (caller === "nobody") throw new ApiError(401, "not_logged_in");
    if (caller === "stranger") throw new ApiError(403, "not_allowed");
    response.set("Cache-Control", "private, no-store");
    next();
  };

export function accessEndpoints(identify: IdentifyCaller): Router {
  const router = Router();
  router.get("/session", async (request, response) => {
    // Pages that anybody may read ask this too, so they go on working when Auth0 doesn't
    const caller = await identify(request.headers.authorization).catch((error: unknown) => void unavailable(error));
    response.set("Cache-Control", "private, no-store").json({ isOwner: caller === "allowed" });
  });
  return router;
}
