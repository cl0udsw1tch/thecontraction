import "server-only";
import { createWebLogin } from "@thecontraction/auth/web";

export const { proxy, authorization } = createWebLogin({
  app: "JOURNAL",
  requiresLogin: (path) => /^\/(write|edit)(\/|$)/.test(path),
  landing: "/write",
});
