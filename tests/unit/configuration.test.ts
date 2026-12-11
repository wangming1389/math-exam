import { afterEach, describe, expect, it, vi } from "vitest";
import { requireTemporarySchema } from "@/shared/lib/database-scope";

vi.mock("server-only", () => ({}));
import { adminCredentials } from "@/modules/auth/infrastructure/admin-credentials";
import { hashPassword, verifyPassword } from "@/modules/auth/infrastructure/auth-crypto";

afterEach(() => vi.unstubAllEnvs());

describe("admin password configuration", () => {
  it("derives the hash from ADMIN_PASSWORD and keeps the raw password out of the credential DTO", () => {
    vi.stubEnv("ADMIN_USERNAME", "configured-admin");
    vi.stubEnv("ADMIN_PASSWORD", "synthetic-test-password");
    const credential = adminCredentials();
    expect(credential.username).toBe("configured-admin");
    expect(credential).not.toHaveProperty("password");
    expect(credential.passwordHash).not.toContain("synthetic-test-password");
    expect(verifyPassword("synthetic-test-password", credential.passwordHash!)).toBe(true);
    expect(verifyPassword("wrong-password", credential.passwordHash!)).toBe(false);
    expect(adminCredentials().passwordHash).toBe(credential.passwordHash);
  });
  it("refreshes the derived credential when the configured password changes", () => {
    vi.stubEnv("ADMIN_PASSWORD", "first-synthetic-password");
    const first = adminCredentials().passwordHash!;
    vi.stubEnv("ADMIN_PASSWORD", "second-synthetic-password");
    const second = adminCredentials().passwordHash!;
    expect(second).not.toBe(first);
    expect(verifyPassword("second-synthetic-password", second)).toBe(true);
    expect(verifyPassword("first-synthetic-password", second)).toBe(false);
  });
  it("does not configure a blank password", () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect(adminCredentials().passwordHash).toBeUndefined();
  });
  it("uses a fresh salt for each generated hash", () => {
    expect(hashPassword("synthetic-password")).not.toBe(hashPassword("synthetic-password"));
  });
});

describe("temporary database scope", () => {
  it("accepts only a generated E2E schema name", () => {
    const schema = `math_e2e_${"a".repeat(32)}`;
    expect(requireTemporarySchema(schema)).toBe(schema);
  });
  it.each([
    undefined,
    "",
    "public",
    "math_e2e_",
    "math_e2e_example",
    `math_e2e_${"a".repeat(32)},public`,
    'public"; DROP SCHEMA public CASCADE; --',
  ])("refuses unsafe scope %s", (schema) => {
    expect(() => requireTemporarySchema(schema)).toThrow();
  });
});
