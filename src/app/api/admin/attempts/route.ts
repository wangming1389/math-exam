import { endpoint } from "@/shared/server/http";
import { requireAdmin } from "@/modules/auth/server";
import { adminAttempts } from "@/modules/attempts/server";
export async function GET(request: Request) {
  return endpoint(async () => {
    await requireAdmin();
    return adminAttempts(Object.fromEntries(new URL(request.url).searchParams));
  });
}
