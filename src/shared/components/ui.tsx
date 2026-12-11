import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./theme-toggle";
import { BRAND } from "@/shared/lib/brand";

export function Button({
  children,
  loading,
  variant = "primary",
  className = "",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoaderCircle size={17} className="spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div className={`notice ${error ? "notice-error" : ""}`} role={error ? "alert" : "status"}>
      {children}
    </div>
  );
}
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label={`${BRAND.name} — Trang chủ`}>
      <span className="logo-symbol">
        <Image src={BRAND.icon} alt="" width={32} height={32} unoptimized />
      </span>
      <span className="logo-label">{BRAND.name}</span>
    </Link>
  );
}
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
export function LoadingState({ text = "Đang tải…" }: { text?: string }) {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle className="spin" size={24} />
      <p>{text}</p>
    </div>
  );
}
