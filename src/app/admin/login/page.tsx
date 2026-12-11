import { redirect } from "next/navigation";
import { isAdmin } from "@/modules/auth/server";
import { LoginScreen } from "@/modules/auth/presentation/login-screen";
export const dynamic = "force-dynamic";
export const metadata = { title: "Đăng nhập giáo viên", robots: { index: false, follow: false } };
export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return <LoginScreen />;
}
