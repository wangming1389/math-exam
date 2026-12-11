import { endpoint } from "@/shared/server/http";
import { requireAdmin } from "@/modules/auth/server";
import { adminAttempts } from "@/modules/attempts/server";
export async function GET(request: Request) {
  return endpoint(async () => {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const status = params.get("status") ?? "all";
    const page = Math.max(1, Math.min(10000, Number.parseInt(params.get("page") ?? "1") || 1));
    return adminAttempts(
      (params.get("search") ?? "").slice(0, 100),
      ["all", "active", "pending", "reviewed"].includes(status) ? status : "all",
      page,
    );
  });
}
