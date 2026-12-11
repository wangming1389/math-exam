import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav aria-label="Điều hướng chính">
          <ThemeToggle />
          <Link href="/admin" className="admin-link">
            Quản trị <ArrowUpRight size={15} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
