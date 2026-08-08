import { describe, it, expect, beforeAll } from "vitest";

beforeAll(() => {
  process.env.JWT_SECRET = "test_access_secret";
  process.env.JWT_REFRESH_SECRET = "test_refresh_secret";
  process.env.JWT_ACCESS_EXPIRES_IN = "15m";
  process.env.JWT_REFRESH_EXPIRES_IN = "7d";
});

describe("tokens", () => {
  it("signs and verifies an access token round-trip", async () => {
    const { signAccessToken, verifyAccessToken } = await import("../lib/tokens.js");
    const token = signAccessToken({ sub: "user-1", role: "ADMIN", email: "a@b.com" });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("user-1");
    expect(payload.role).toBe("ADMIN");
    expect(payload.email).toBe("a@b.com");
  });

  it("throws when verifying a tampered access token", async () => {
    const { signAccessToken, verifyAccessToken } = await import("../lib/tokens.js");
    const token = signAccessToken({ sub: "user-1", role: "CASHIER", email: "a@b.com" });
    const tampered = token.slice(0, -2) + "xx";
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it("signs and verifies a refresh token round-trip", async () => {
    const { signRefreshToken, verifyRefreshToken } = await import("../lib/tokens.js");
    const token = signRefreshToken("user-42");
    const payload = verifyRefreshToken(token);
    expect(payload.sub).toBe("user-42");
  });

  it("computes a refresh expiry date roughly REFRESH_EXPIRES_IN from now", async () => {
    const { refreshExpiryDate } = await import("../lib/tokens.js");
    const expiry = refreshExpiryDate();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const diff = expiry.getTime() - Date.now();
    expect(diff).toBeGreaterThan(sevenDaysMs - 5000);
    expect(diff).toBeLessThan(sevenDaysMs + 5000);
  });
});
