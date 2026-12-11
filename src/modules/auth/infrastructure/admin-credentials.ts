import "server-only";
import { hashPassword, hashToken } from "./auth-crypto";

// Cache only the derived credential. Configuration in the server environment remains the source.
let cached: { fingerprint: string; passwordHash: string } | undefined;

export function adminCredentials() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password)
    return { username: process.env.ADMIN_USERNAME ?? "admin", passwordHash: undefined };
  const fingerprint = hashToken(password);
  if (cached?.fingerprint !== fingerprint)
    cached = { fingerprint, passwordHash: hashPassword(password) };
  return { username: process.env.ADMIN_USERNAME ?? "admin", passwordHash: cached.passwordHash };
}
