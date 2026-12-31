import type { IdentifyCaller } from "@thecontraction/auth/api";
import type { RequestHandler, Response } from "express";
import { ApiError } from "../../errors.js";

/** Put in front of everything but the health check: babel is only for the users on its list. */
export const requireUser =
  (identify: IdentifyCaller): RequestHandler =>
  async (request, response, next) => {
    const caller = await identify(request.headers.authorization).catch((error: unknown) => {
      console.error("A login can't be checked:", error);
      throw new ApiError(503, "login_unavailable");
    });
    if (caller.status === "nobody") throw new ApiError(401, "not_logged_in");
    if (caller.status === "stranger") throw new ApiError(403, "not_allowed");
    response.locals.callerId = caller.userId;
    next();
  };

/** The Auth0 id of who sent the request. Only behind `requireUser`. */
export function callerId(response: Response): string {
  const id: unknown = response.locals.callerId;
  if (typeof id !== "string") throw new Error("This route is not behind requireUser");
  return id;
}
