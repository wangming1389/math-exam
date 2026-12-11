import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { requireAdmin } from "@/modules/auth/server";
import { configureExam } from "@/modules/exams/server";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await requireAdmin();
    await configureExam((await params).id, await readJson(request));
    return { ok: true };
  });
}
