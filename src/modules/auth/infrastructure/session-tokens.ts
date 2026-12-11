import "server-only";
import { cookies } from "next/headers";
import type { SessionTokens } from "../application/ports";

const ADMIN_COOKIE = "math_admin";
const STUDENT_COOKIE = "math_student";
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export const sessionTokens: SessionTokens = {
  async readAdmin() {
    return (await cookies()).get(ADMIN_COOKIE)?.value;
  },
  async writeAdmin(token) {
    (await cookies()).set(ADMIN_COOKIE, token, { ...options, maxAge: 43_200 });
  },
  async clearAdmin() {
    (await cookies()).delete(ADMIN_COOKIE);
  },
  async readStudent() {
    return (await cookies()).get(STUDENT_COOKIE)?.value;
  },
  async writeStudent(token) {
    (await cookies()).set(STUDENT_COOKIE, token, { ...options, maxAge: 60 * 60 * 24 * 30 });
  },
};
