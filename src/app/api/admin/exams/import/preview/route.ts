import { requireAdmin } from "@/modules/auth/server";
import { MAX_IMPORT_BYTES, previewImport } from "@/modules/exams/server";
import { HttpError, assertSameOrigin, endpoint, readBody } from "@/shared/server/http";

export async function POST(request: Request) {
  return endpoint(async () => {
    assertSameOrigin(request);
    await requireAdmin();
    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("multipart/form-data"))
      throw new HttpError("Vui lòng chọn file để import.");
    const bytes = await readBody(request, MAX_IMPORT_BYTES + 65536);
    let form: FormData;
    try {
      form = await new Response(bytes, { headers: { "Content-Type": type } }).formData();
    } catch {
      throw new HttpError("Dữ liệu tải lên không hợp lệ.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError("Chưa chọn file đề.");
    return previewImport(new Uint8Array(await file.arrayBuffer()), file.name);
  });
}
