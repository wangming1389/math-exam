import "server-only";
import { createAuthService } from "./application/auth-service";
import * as sessions from "./infrastructure/session-repository";
import { sessionTokens } from "./infrastructure/session-tokens";
import { hashToken, newToken, verifyPassword } from "./infrastructure/auth-crypto";
import { adminCredentials } from "./infrastructure/admin-credentials";

const service = createAuthService({
  sessions,
  tokens: sessionTokens,
  hashToken,
  newToken,
  verifyPassword,
  credentials: adminCredentials,
});
export const { requireAdmin, isAdmin, login, logout, studentOwner } = service;

export function clientIp(request: Request) {
  return process.env.VERCEL
    ? (request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "unknown")
    : "local";
}
export async function limitStarts(request: Request) {
  await service.limitStarts(clientIp(request));
}
