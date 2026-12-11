import { requireAdmin } from "@/modules/auth/server";
import { createImportedExam } from "@/modules/exams/server";
import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await requireAdmin();
    return createImportedExam(await readJson(request, 2 * 1024 * 1024));
  });
}
