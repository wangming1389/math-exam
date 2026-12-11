"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  examImportSchema,
  MAX_IMPORT_BYTES,
  type ExamImport,
  type ImportPreview,
} from "@/modules/exams/domain/import-schema";
import type { Question } from "@/modules/exams/domain/exam";
import { updateDraftQuestion } from "@/modules/exams/domain/exam-draft";
import { api, errorMessage } from "@/shared/lib/api";

/** Owns the preview lifecycle and HTTP operations; view components only render and emit edits. */
export function useExamImport() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const validation = useMemo(
    () => (preview ? examImportSchema.safeParse(preview.draft) : null),
    [preview],
  );

  function changeFile(file: File | null) {
    setSelectedFile(file);
    setPreview(null);
    setReviewed(false);
    setError("");
  }

  async function inspect() {
    if (!selectedFile?.size) {
      setError("Vui lòng chọn file đề.");
      return;
    }
    if (selectedFile.size > MAX_IMPORT_BYTES) {
      setError("File tối đa 3 MB.");
      return;
    }
    setLoading(true);
    setError("");
    setPreview(null);
    setReviewed(false);
    const form = new FormData();
    form.set("file", selectedFile);
    try {
      setPreview(
        await api<ImportPreview>("/api/admin/exams/import/preview", { method: "POST", body: form }),
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function create() {
    if (!preview || !validation?.success || !reviewed) return;
    setLoading(true);
    setError("");
    try {
      await api("/api/admin/exams/import", {
        method: "POST",
        body: JSON.stringify({ draft: preview.draft, sourceFile: preview.sourceFile, reviewed }),
      });
      router.push("/admin/exams");
      router.refresh();
    } catch (error) {
      setError(errorMessage(error));
      setLoading(false);
    }
  }

  function updateDraft(patch: Partial<ExamImport>) {
    setPreview((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
    setReviewed(false);
  }

  function updateQuestion(id: string, patch: Partial<Question>) {
    setPreview((current) =>
      current
        ? {
            ...current,
            draft: {
              ...current.draft,
              questions: updateDraftQuestion(current.draft.questions, id, patch),
            },
          }
        : current,
    );
    setReviewed(false);
  }

  return {
    selectedFile,
    preview,
    loading,
    error,
    reviewed,
    validation,
    changeFile,
    inspect,
    create,
    updateDraft,
    updateQuestion,
    setReviewed,
  };
}
