import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { createIdentifyCaller, readAccessSettings, type IdentifyCaller } from "./api.js";

const settings = { domain: "tenant.example", audience: "https://journal.example", userIds: ["auth0|me"] };

describe("identifyCaller", () => {
  let identify: IdentifyCaller;
  let key: CryptoKey;
  const sign = (claims: { sub?: string; iss?: string; aud?: string; exp?: string | number } = {}, by = key) => {
    const { sub = "auth0|me", iss = "https://tenant.example/", aud = settings.audience, exp = "1h" } = claims;
    return new SignJWT({}).setProtectedHeader({ alg: "RS256", kid: "one" }).setSubject(sub).setIssuer(iss).setAudience(aud).setExpirationTime(exp).sign(by);
  };
  const as = async (token: Promise<string>) => identify(`Bearer ${await token}`);

  beforeAll(async () => {
    const pair = await generateKeyPair("RS256");
    key = pair.privateKey;
    identify = createIdentifyCaller(settings, createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: "one", alg: "RS256" }] }));
  });

  it("lets in only the listed users", async () => {
    expect(await as(sign())).toEqual({ status: "allowed", userId: "auth0|me" });
    expect(await as(sign({ sub: "auth0|somebody" }))).toEqual({ status: "stranger" });
  });

  it("refuses tokens that aren't for this API, are old or are signed by somebody else", async () => {
    expect(await as(sign({ aud: "https://babel.example" }))).toEqual({ status: "nobody" });
    expect(await as(sign({ iss: "https://other.example/" }))).toEqual({ status: "nobody" });
    expect(await as(sign({ exp: Math.floor(Date.now() / 1000) - 60 }))).toEqual({ status: "nobody" });
    expect(await as(sign({}, (await generateKeyPair("RS256")).privateKey))).toEqual({ status: "nobody" });
    const unsigned = [{ alg: "none" }, { sub: "auth0|me", iss: "https://tenant.example/", aud: settings.audience, exp: 9999999999 }];
    expect(await identify(`Bearer ${unsigned.map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".")}.`)).toEqual({ status: "nobody" });
    for (const header of [undefined, "", "Bearer", "Bearer made-up", `Basic ${await sign()}`]) expect(await identify(header)).toEqual({ status: "nobody" });
  });

  it("doesn't call a token wrong when the keys can't be fetched", async () => {
    const offline = createIdentifyCaller(settings, () => Promise.reject(new TypeError("fetch failed")));
    await expect(offline(`Bearer ${await sign()}`)).rejects.toThrow("fetch failed");
  });

  it("lets nobody in without settings", async () => {
    expect(await createIdentifyCaller(null)(`Bearer ${await sign()}`)).toEqual({ status: "nobody" });
  });
});

describe("readAccessSettings", () => {
  const read = (env: NodeJS.ProcessEnv) => readAccessSettings("APP", "APP_USERS", env);
  it("reads all of it or none", () => {
    expect(read({ APP_AUTH0_DOMAIN: "d", APP_AUTH0_AUDIENCE: "a", APP_USERS: "auth0|1, auth0|2" })).toEqual({ domain: "d", audience: "a", userIds: ["auth0|1", "auth0|2"] });
    expect(read({ APP_AUTH0_DOMAIN: "", APP_AUTH0_AUDIENCE: "a", APP_USERS: "" })).toBeNull();
    expect(() => read({ APP_AUTH0_DOMAIN: "d", APP_AUTH0_AUDIENCE: "a" })).toThrow("APP_USERS");
    expect(() => read({ APP_AUTH0_DOMAIN: "d", APP_AUTH0_AUDIENCE: "a", APP_USERS: "," })).toThrow("nobody");
  });
});
