import "server-only";
import { createWebLogin } from "@thecontraction/auth/web";

export const { proxy, authorization } = createWebLogin({
  app: "BABEL",
  // The API refuses by itself, with an answer the page can show
  requiresLogin: (path) => path !== "/login-problem" && !path.startsWith("/api/"),
  landing: "/",
});
