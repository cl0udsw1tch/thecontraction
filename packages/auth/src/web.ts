import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse, type NextRequest } from "next/server";

const DAY = 24 * 60 * 60;
/** The only addresses of the SDK that are open. It has more, such as for passkeys and account management. */
const ROUTES = ["/auth/login", "/auth/callback", "/auth/logout"];

/** Why somebody is on the `/login-problem` page, in its `reason`. */
export type LoginProblem = "failed" | "not_allowed" | "not_set_up";
export const loginProblemPath = (reason: LoginProblem) => `/login-problem?reason=${reason}`;

export interface WebLoginOptions {
  /** Prefix of the app's variables, e.g. `JOURNAL`. */
  app: string;
  /** Pages that send whoever isn't logged in to Auth0. What somebody may do is for the API to decide, not for this. */
  requiresLogin: (path: string) => boolean;
  /** Where logging in leads when it didn't start from a page. */
  landing: string;
}

/** Null when nothing is set up. Read when first needed: `next build` runs without any of it. */
function createClient(app: string, landing: string): Auth0Client | null {
  const read = (name: string) => process.env[`${app}_${name}`]?.trim() || undefined;
  const [domain, clientId, clientSecret] = [read("AUTH0_DOMAIN"), read("AUTH0_CLIENT_ID"), read("AUTH0_CLIENT_SECRET")];
  if (domain === undefined && clientId === undefined && clientSecret === undefined) return null;
  const [audience, secret, appBaseUrl] = [read("AUTH0_AUDIENCE"), read("SESSION_SECRET"), read("WEB_URL")];
  if (!domain || !clientId || !clientSecret || !audience || !secret || !appBaseUrl) {
    throw new Error(`To log in, set all of ${["AUTH0_DOMAIN", "AUTH0_CLIENT_ID", "AUTH0_CLIENT_SECRET", "AUTH0_AUDIENCE", "SESSION_SECRET", "WEB_URL"].map((name) => `${app}_${name}`).join(", ")}`);
  }
  const secure = appBaseUrl.startsWith("https://");
  // Cookies ignore the port, so on localhost every app needs a name of its own
  const cookie = `${app.toLowerCase()}_login`;
  return new Auth0Client({
    domain,
    clientId,
    clientSecret,
    secret,
    appBaseUrl,
    signInReturnToPath: landing,
    authorizationParameters: { audience, scope: "openid profile email offline_access" },
    session: { rolling: true, inactivityDuration: 7 * DAY, absoluteDuration: 30 * DAY, cookie: { name: cookie, sameSite: "lax", secure } },
    transactionCookie: { prefix: `${cookie}_attempt_`, sameSite: "lax", secure },
    // The browser never gets a token
    enableAccessTokenEndpoint: false,
    tokenRefreshBuffer: 60,
    enableTelemetry: false,
    onCallback: async (error, context) => {
      if (error) console.error("Logging in failed:", error);
      return NextResponse.redirect(new URL(error ? loginProblemPath("failed") : (context.returnTo ?? landing), appBaseUrl));
    },
  });
}

export function createWebLogin({ app, requiresLogin, landing }: WebLoginOptions) {
  let client: Auth0Client | null | undefined;
  const getClient = () => (client === undefined ? (client = createClient(app, landing)) : client);

  /** For the app's `proxy.ts`: serves `/auth/*`, keeps the session and its access token fresh, and guards pages. */
  async function proxy(request: NextRequest): Promise<NextResponse> {
    const auth0 = getClient();
    const path = request.nextUrl.pathname;
    const isRoute = ROUTES.includes(path);
    const lead = (to: string) => NextResponse.redirect(new URL(to, process.env[`${app}_WEB_URL`] || request.nextUrl.origin));

    if (auth0 === null) return isRoute || requiresLogin(path) ? lead(loginProblemPath("not_set_up")) : NextResponse.next();
    if (isRoute) {
      const response = await auth0.middleware(request);
      return response.status >= 500 ? lead(loginProblemPath("failed")) : response;
    }
    // The SDK would answer these itself
    if (/^\/(auth|me|my-org)(\/|$)/.test(path)) return NextResponse.next();

    const response = await auth0.middleware(request);
    try {
      // Refreshed here, because a page can't store the new token
      await auth0.getAccessToken(request, response);
    } catch {
      // Not logged in, or not any more
      if (requiresLogin(path)) return lead(`/auth/login?${new URLSearchParams({ returnTo: path + request.nextUrl.search })}`);
    }
    return response;
  }

  /** What to send to the app's API from a page or a route: the `Authorization` header, or nothing when nobody is logged in. */
  async function authorization(): Promise<Record<string, string>> {
    try {
      const token = await getClient()?.getAccessToken();
      return token ? { authorization: `Bearer ${token.token}` } : {};
    } catch {
      return {};
    }
  }

  return { proxy, authorization };
}
