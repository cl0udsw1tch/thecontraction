import type { IdentifyCaller } from "@thecontraction/auth/api";
import { Router, type RequestHandler, type Response } from "express";
import { ApiError } from "../../errors.js";

const unavailable = (error: unknown) => {
  console.error("A login can't be checked:", error);
  return new ApiError(503, "login_unavailable");
};

/** Put in front of everything that only writers may do. */
export const requireWriter =
  (identify: IdentifyCaller): RequestHandler =>
  async (request, response, next) => {
    const caller = await identify(request.headers.authorization).catch((error: unknown) => {
      throw unavailable(error);
    });
    if (caller.status === "nobody") throw new ApiError(401, "not_logged_in");
    if (caller.status === "stranger") throw new ApiError(403, "not_allowed");
    response.locals.callerId = caller.userId;
    response.set("Cache-Control", "private, no-store");
    next();
  };

/** The Auth0 id of who sent the request. Only behind `requireWriter`. */
export function callerId(response: Response): string {
  const id: unknown = response.locals.callerId;
  if (typeof id !== "string") throw new Error("This route is not behind requireWriter");
  return id;
}

export function accessEndpoints(identify: IdentifyCaller): Router {
  const router = Router();
  router.get("/session", async (request, response) => {
    // Pages that anybody may read ask this too, so they go on working when Auth0 doesn't
    const caller = await identify(request.headers.authorization).catch((error: unknown) => void unavailable(error));
    response.set("Cache-Control", "private, no-store").json({ canWrite: caller?.status === "allowed" });
  });
  return router;
}
