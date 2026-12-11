import { ApplicationError } from "@/shared/domain/application-error";
import type { AuthDependencies } from "./ports";
import { loginSchema } from "./login-input";

export function createAuthService({
  sessions,
  tokens,
  hashToken,
  newToken,
  verifyPassword,
  credentials,
}: AuthDependencies) {
  async function requireAdmin() {
    if (!(await isAdmin()))
      throw new ApplicationError("Vui lòng đăng nhập quản trị.", "unauthenticated");
  }
  async function isAdmin() {
    const token = await tokens.readAdmin();
    return token ? sessions.hasSession(hashToken(token)) : false;
  }

  async function login(input: unknown, ip: string) {
    const { username, password } = loginSchema.parse(input);
    if (!(await sessions.consumeRateLimit(`login:${hashToken(ip)}`, 10, 900)))
      throw new ApplicationError(
        "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.",
        "rate_limited",
      );
    const { username: expectedUsername, passwordHash: stored } = credentials();
    if (!stored) throw new ApplicationError("Chưa thiết lập tài khoản quản trị.", "unavailable");
    const valid = verifyPassword(password, stored);
    if (!valid || username !== expectedUsername)
      throw new ApplicationError("Tên đăng nhập hoặc mật khẩu chưa đúng.", "unauthenticated");
    const token = newToken();
    await sessions.createSession(hashToken(token));
    await tokens.writeAdmin(token);
  }
  async function logout() {
    const token = await tokens.readAdmin();
    if (token) await sessions.deleteSession(hashToken(token));
    await tokens.clearAdmin();
  }
  async function studentOwner(create = false): Promise<string> {
    let token = await tokens.readStudent();
    if (!token && create) {
      token = newToken();
      await tokens.writeStudent(token);
    }
    if (!token)
      throw new ApplicationError(
        "Không tìm thấy phiên làm bài. Vui lòng dùng đúng trình duyệt đã bắt đầu bài.",
        "unauthenticated",
      );
    return hashToken(token);
  }
  async function limitStarts(ip: string) {
    if (!(await sessions.consumeRateLimit(`start:${hashToken(ip)}`, 30, 3600)))
      throw new ApplicationError(
        "Bạn đã bắt đầu quá nhiều bài. Vui lòng thử lại sau.",
        "rate_limited",
      );
  }

  return { requireAdmin, isAdmin, login, logout, studentOwner, limitStarts };
}
