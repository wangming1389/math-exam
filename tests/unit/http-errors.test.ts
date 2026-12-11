import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationError, type ErrorCode } from "@/shared/domain/application-error";

vi.mock("server-only", () => ({}));
import { endpoint, HttpError, assertSameOrigin } from "@/shared/server/http";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("automatic request origin", () => {
  it("accepts a local hostname without an APP_URL setting", () => {
    const request = new Request("http://localhost:3100/api/test", {
      headers: { Host: "127.0.0.1:3100", Origin: "http://127.0.0.1:3100" },
    });
    expect(() => assertSameOrigin(request)).not.toThrow();
  });
  it("uses the browser-facing host and protocol on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    const request = new Request("http://internal:3000/api/test", {
      headers: {
        Host: "hoc-toan.example",
        Origin: "https://hoc-toan.example",
        "x-forwarded-proto": "https",
      },
    });
    expect(() => assertSameOrigin(request)).not.toThrow();
  });
  it("rejects a foreign origin even with a forged forwarded hostname", () => {
    vi.stubEnv("VERCEL", "1");
    const request = new Request("https://hoc-toan.example/api/test", {
      headers: {
        Host: "hoc-toan.example",
        Origin: "https://attacker.invalid",
        "x-forwarded-host": "attacker.invalid",
      },
    });
    expect(() => assertSameOrigin(request)).toThrow();
  });
  it("rejects a missing origin", () => {
    expect(() => assertSameOrigin(new Request("https://hoc-toan.example/api/test"))).toThrow();
  });
  it("does not trust forwarded protocol outside Vercel", () => {
    vi.stubEnv("VERCEL", "");
    const request = new Request("http://localhost:3000/api/test", {
      headers: { Origin: "https://localhost:3000", "x-forwarded-proto": "https" },
    });
    expect(() => assertSameOrigin(request)).toThrow();
  });
});

describe("HTTP translation at the transport boundary", () => {
  it.each<[ErrorCode, number]>([
    ["validation", 400],
    ["unauthenticated", 401],
    ["not_found", 404],
    ["conflict", 409],
    ["too_large", 413],
    ["rate_limited", 429],
    ["unavailable", 503],
  ])("maps application code %s to HTTP %s", async (code, status) => {
    const response = await endpoint(async () => {
      throw new ApplicationError("Public message", code);
    });
    expect(response.status).toBe(status);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "Public message" });
  });
  it("preserves a transport-only rejection", async () => {
    const response = await endpoint(async () => {
      throw new HttpError("Invalid origin", 403);
    });
    expect(response.status).toBe(403);
  });
  it("does not reveal an unexpected internal error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await endpoint(async () => {
      throw new Error("Private database detail");
    });
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("Private database detail");
    expect(log).toHaveBeenCalledWith("Request failed:", "Error");
  });
});
