import { describe, expect, it } from "vitest";
import { healthResponseSchema, loginRequestSchema } from "./index.js";

describe("contracts", () => {
  it("accepts a health response", () => {
    const parsed = healthResponseSchema.parse({
      status: "ok",
      checks: { database: "ok", paperRenderer: "ok" },
    });
    expect(parsed.status).toBe("ok");
  });

  it("rejects a login without a password", () => {
    expect(loginRequestSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});
