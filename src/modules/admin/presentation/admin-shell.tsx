"use client";
import { useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, BookOpen, LogOut, ArrowUpRight } from "lucide-react";
import { Button } from "@/shared/components/ui";
import { Logo } from "@/shared/components/logo";
import { api } from "@/shared/lib/api";
import { ThemeToggle } from "@/shared/components/theme-toggle";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      await api("/api/admin/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      setError("Chưa thể đăng xuất. Hãy thử lại.");
      setLoggingOut(false);
    }
  }
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Logo />
          <ThemeToggle />
        </div>
        <nav aria-label="Quản trị">
          <Link
            href="/admin"
            className={
              pathname === "/admin" || pathname.startsWith("/admin/attempts") ? "active" : ""
            }
          >
            <LayoutDashboard size={19} />
            Kết quả bài làm
          </Link>
          <Link href="/admin/exams" className={pathname.startsWith("/admin/exams") ? "active" : ""}>
            <BookOpen size={19} />
            Quản lý đề
          </Link>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="teacher-profile">
            <span>GV</span>
            <div>
              <strong>Giáo viên</strong>
              <small>Quản trị hệ thống</small>
            </div>
          </div>
          <Link
            href="/"
            className="button button-secondary sidebar-public-link"
            aria-label="Xem trang học sinh"
            title="Xem trang học sinh"
          >
            <span>Xem trang học sinh</span> <ArrowUpRight size={16} />
          </Link>
          <Button
            variant="ghost"
            className="sidebar-logout-button"
            onClick={logout}
            loading={loggingOut}
          >
            <LogOut size={15} /> <span>Đăng xuất</span>
          </Button>
          {error && (
            <p role="alert" className="small-error">
              {error}
            </p>
          )}
        </div>
      </aside>
      <main id="main" className="admin-main">
        {children}
      </main>
    </div>
  );
}
