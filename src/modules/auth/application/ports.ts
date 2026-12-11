export interface SessionRepository {
  createSession(tokenHash: string): Promise<void>;
  hasSession(tokenHash: string): Promise<boolean>;
  deleteSession(tokenHash: string): Promise<void>;
  consumeRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>;
}

/** Logical session tokens; HTTP cookie names and flags belong to the adapter. */
export interface SessionTokens {
  readAdmin(): Promise<string | undefined>;
  writeAdmin(token: string): Promise<void>;
  clearAdmin(): Promise<void>;
  readStudent(): Promise<string | undefined>;
  writeStudent(token: string): Promise<void>;
}

export interface AuthDependencies {
  sessions: SessionRepository;
  tokens: SessionTokens;
  hashToken(token: string): string;
  newToken(): string;
  verifyPassword(password: string, storedHash: string): boolean;
  credentials(): { username: string; passwordHash: string | undefined };
}
