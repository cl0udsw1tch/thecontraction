import { logInSchema } from "@thecontraction/journal-contracts";
import express, { Router, type CookieOptions, type Request, type RequestHandler } from "express";
import { ApiError, parse } from "../../errors.js";
import { SESSION_DAYS, type AccessService } from "./access-service.js";

const COOKIE = "journal_session";

const tokenOf = (request: Request): string | undefined =>
  request.headers.cookie
    ?.split(";")
    .map((pair) => pair.trim().split("="))
    .find(([name]) => name === COOKIE)?.[1];

/** Put in front of everything that only the owner may do. */
export const requireOwner =
  (access: AccessService): RequestHandler =>
  async (request, response, next) => {
    if (!(await access.isOwner(tokenOf(request)))) throw new ApiError(401, "not_logged_in");
    response.set("Cache-Control", "private, no-store");
    next();
  };

export function accessEndpoints(service: AccessService, secure: boolean): Router {
  const router = Router();
  // `lax`: another site can't make the browser send it with anything that changes something
  const options: CookieOptions = { httpOnly: true, sameSite: "lax", secure, path: "/" };

  router.get("/session", async (request, response) => {
    response.json({ isOwner: await service.isOwner(tokenOf(request)) });
  });
  router.post("/session", express.json(), async (request, response) => {
    const token = await service.logIn(parse(logInSchema, request.body).password);
    response.cookie(COOKIE, token, { ...options, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 }).status(204).end();
  });
  router.delete("/session", async (request, response) => {
    await service.logOut(tokenOf(request));
    response.clearCookie(COOKIE, options).status(204).end();
  });
  return router;
}
