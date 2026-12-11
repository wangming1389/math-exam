import { assertSameOrigin, endpoint } from "@/shared/server/http";
import { logout } from "@/modules/auth/server";
export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await logout();
    return { ok: true };
  });
}
