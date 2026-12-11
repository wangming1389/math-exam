import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { clientIp, login } from "@/modules/auth/server";
export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await login(await readJson(request), clientIp(request));
    return { ok: true };
  });
}
