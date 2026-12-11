import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { requireAdmin } from "@/modules/auth/server";
import { adminAttempt, reviewAttempt, reviewSchema } from "@/modules/attempts/server";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, context: Context) {
  return endpoint(async () => {
    await requireAdmin();
    return adminAttempt((await context.params).id);
  });
}
export async function PATCH(request: Request, context: Context) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await requireAdmin();
    return reviewAttempt(
      (await context.params).id,
      reviewSchema.parse(await readJson(request, 1024 * 1024)),
    );
  });
}
