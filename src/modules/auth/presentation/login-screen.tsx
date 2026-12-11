import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "./login-form";
import { Logo } from "@/shared/components/logo";
import { ThemeToggle } from "@/shared/components/theme-toggle";

export function LoginScreen() {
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
