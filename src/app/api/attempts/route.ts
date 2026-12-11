import { assertSameOrigin, endpoint, readJson } from "@/shared/server/http";
import { limitStarts, studentOwner } from "@/modules/auth/server";
import { startAttempt, startSchema } from "@/modules/attempts/server";
export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    const data = startSchema.parse(await readJson(request));
    await limitStarts(request);
    return startAttempt(data, await studentOwner(true));
  });
}
