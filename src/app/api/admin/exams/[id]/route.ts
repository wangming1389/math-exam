import { z } from "zod";
import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { requireAdmin } from "@/modules/auth/server";
import { configureExam } from "@/modules/exams/server";
const schema = z.object({
  durationMinutes: z.number().int().min(1).max(300),
  published: z.boolean(),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
});
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await requireAdmin();
    const data = schema.parse(await readJson(request));
    await configureExam((await params).id, data);
    return { ok: true };
  });
}
