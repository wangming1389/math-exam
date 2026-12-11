import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isAdmin } from "@/modules/auth/server";
import { LoginForm } from "@/modules/auth/presentation/login-form";
import { Logo } from "@/shared/components/ui";
import { ThemeToggle } from "@/shared/components/theme-toggle";
export const dynamic = "force-dynamic";
export const metadata = { title: "Đăng nhập giáo viên", robots: { index: false, follow: false } };
export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />
          <div className="header-actions">
            <ThemeToggle />
            <Link className="text-link" href="/">
              <ArrowLeft size={16} /> Về trang học sinh
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="login-page">
        <LoginForm />
      </main>
    </>
  );
}
