import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessSettings {
  /** The Auth0 tenant, e.g. `example.us.auth0.com`. */
  domain: string;
  /** The identifier of this API in Auth0. Tokens for another API are refused. */
  audience: string;
  /** The Auth0 ids of the users who are let in. */
  userIds: string[];
}

/** `nobody`: no token, or not a valid one. `stranger`: a valid login of somebody who isn't let in. `userId` is the Auth0 id. */
export type Caller = { status: "nobody" } | { status: "stranger" } | { status: "allowed"; userId: string };

/** Tells who sent a request, from its `Authorization` header. */
export type IdentifyCaller = (authorization: string | undefined) => Promise<Caller>;

/**
 * Reads `<APP>_AUTH0_DOMAIN`, `<APP>_AUTH0_AUDIENCE` and the variable that lists the users, separated by commas.
 * Null when none is set. Some but not all of them is a mistake, so that throws.
 */
export function readAccessSettings(app: string, usersVariable: string, env: NodeJS.ProcessEnv = process.env): AccessSettings | null {
  const names = [`${app}_AUTH0_DOMAIN`, `${app}_AUTH0_AUDIENCE`, usersVariable] as const;
  const [domain, audience, users] = names.map((name) => env[name]?.trim() || undefined);
  // The audience may have a default, so it doesn't count as set up
  if (domain === undefined && users === undefined) return null;
  if (domain === undefined || audience === undefined || users === undefined) throw new Error(`To log in, set all of ${names.join(", ")}`);
  const userIds = users.split(",").map((id) => id.trim()).filter((id) => id !== "");
  if (userIds.length === 0) throw new Error(`${usersVariable} lists nobody`);
  return { domain, audience, userIds };
}

const NOBODY: Caller = { status: "nobody" };

/** Without settings nobody is ever let in. Throws when Auth0's keys can't be fetched. `keys` is for tests. */
export function createIdentifyCaller(settings: AccessSettings | null, keys?: JWTVerifyGetKey): IdentifyCaller {
  if (settings === null) return async () => NOBODY;
  const issuer = `https://${settings.domain}/`;
  const getKey = keys ?? createRemoteJWKSet(new URL(".well-known/jwks.json", issuer));
  return async (authorization) => {
    const token = /^Bearer (\S+)$/i.exec(authorization ?? "")?.[1];
    if (token === undefined) return NOBODY;
    try {
      const { payload } = await jwtVerify(token, getKey, { issuer, audience: settings.audience, algorithms: ["RS256"], requiredClaims: ["sub", "exp"] });
      const userId = payload.sub!;
      return settings.userIds.includes(userId) ? { status: "allowed", userId } : { status: "stranger" };
    } catch (error) {
      const isTokenAtFault = error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout) && error.code !== "ERR_JOSE_GENERIC";
      if (isTokenAtFault) return NOBODY;
      throw error;
    }
  };
}
