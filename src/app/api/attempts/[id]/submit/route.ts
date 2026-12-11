import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { studentOwner } from "@/modules/auth/server";
import { submitStudentAttempt } from "@/modules/attempts/server";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return endpoint(async () => {
    assertSameOrigin(request);
    return submitStudentAttempt(
      (await params).id,
      await studentOwner(),
      await readJson(request, 2 * 1024 * 1024),
    );
  });
}
