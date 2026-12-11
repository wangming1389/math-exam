import { redirect } from "next/navigation";
import { isAdmin } from "@/modules/auth/server";
import { AdminShell } from "@/modules/admin/presentation/admin-shell";
export const dynamic = "force-dynamic";
export const metadata = { title: "Quản trị", robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return <AdminShell>{children}</AdminShell>;
}
