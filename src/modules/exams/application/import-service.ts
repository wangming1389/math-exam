import { z } from "zod";
import { ApplicationError } from "@/shared/domain/application-error";
import { examImportSchema, MAX_IMPORT_BYTES, type ImportPreview } from "../domain/import-schema";
import { questionGroups } from "../domain/question-groups";
import type { ImportDependencies } from "./ports";

export const createImportedSchema = z.object({
  draft: examImportSchema,
  sourceFile: z.string().trim().min(1).max(200),
  reviewed: z.literal(true, { error: "Vui lòng xác nhận đã kiểm tra nội dung và đáp án." }),
});

export function createImportService({ createExam, parseWordExam, newId }: ImportDependencies) {
  function previewImport(bytes: Uint8Array, sourceFile: string): ImportPreview {
    if (bytes.length > MAX_IMPORT_BYTES)
      throw new ApplicationError("File tối đa 3 MB.", "too_large");
    const name = sourceFile.replace(/[\\/]/g, "_").slice(0, 200);
    if (/\.docx$/i.test(name)) {
      try {
        return parseWordExam(bytes, name);
      } catch (error) {
        throw new ApplicationError(
          error instanceof Error ? error.message : "Không đọc được file Word.",
        );
      }
    }
    if (!/\.json$/i.test(name))
      throw new ApplicationError("Chỉ hỗ trợ file Word .docx hoặc JSON .json.");
    let value: unknown;
    try {
      value = JSON.parse(new TextDecoder().decode(bytes).replace(/^\uFEFF/, ""));
    } catch {
      throw new ApplicationError("File JSON không hợp lệ.");
    }
    if (Array.isArray(value)) {
      if (value.length !== 1)
        throw new ApplicationError(
          "Mỗi lần import một đề. Hãy dùng một đối tượng JSON hoặc mảng có một đề.",
        );
      value = value[0];
    }
    return { draft: examImportSchema.parse(value), sourceFile: name, warnings: [] };
  }

  async function createImportedExam(input: unknown) {
    const { draft, sourceFile } = createImportedSchema.parse(input);
    const id = `exam-${newId()}`;
    await createExam({
      ...draft,
      id,
      sourceFile,
      questionCount: questionGroups(draft.questions).length,
      published: false,
    });
    return { id, title: draft.title };
  }

  return { previewImport, createImportedExam };
}
