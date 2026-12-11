import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { studentOwner } from "@/modules/auth/server";
import { answersSchema, loadStudentAttempt, saveStudentAnswers } from "@/modules/attempts/server";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, context: Context) {
  return endpoint(async () => loadStudentAttempt((await context.params).id, await studentOwner()));
}
export async function PUT(request: Request, context: Context) {
  return endpoint(async () => {
    assertSameOrigin(request);
    return saveStudentAnswers(
      (await context.params).id,
      await studentOwner(),
      answersSchema.parse(await readJson(request, 2 * 1024 * 1024)),
    );
  });
}
