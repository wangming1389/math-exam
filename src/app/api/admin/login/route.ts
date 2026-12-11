import { z } from "zod";
import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { clientIp, login } from "@/modules/auth/server";
const schema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});
export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    const data = schema.parse(await readJson(request));
    await login(data.username, data.password, clientIp(request));
    return { ok: true };
  });
}
