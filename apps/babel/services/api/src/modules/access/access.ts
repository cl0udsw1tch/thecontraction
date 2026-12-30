import type { IdentifyCaller } from "@thecontraction/auth/api";
import type { RequestHandler } from "express";
import { ApiError } from "../../errors.js";

/** Put in front of everything but the health check: babel is only for the users on its list. */
export const requireUser =
  (identify: IdentifyCaller): RequestHandler =>
  async (request, _response, next) => {
    const caller = await identify(request.headers.authorization).catch((error: unknown) => {
      console.error("A login can't be checked:", error);
      throw new ApiError(503, "login_unavailable");
    });
    if (caller === "nobody") throw new ApiError(401, "not_logged_in");
    if (caller === "stranger") throw new ApiError(403, "not_allowed");
    next();
  };
