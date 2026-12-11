import { requireAdmin } from "@/modules/auth/server";
import { exampleExam } from "@/modules/exams/domain/example-exam";
import { endpoint } from "@/shared/server/http";
export async function GET() {
  const result = await endpoint(async () => {
    await requireAdmin();
    return exampleExam;
  });
  if (result.ok)
    result.headers.set("Content-Disposition", 'attachment; filename="mau-de-kiem-tra.json"');
  return result;
}
