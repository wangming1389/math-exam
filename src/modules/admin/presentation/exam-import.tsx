"use client";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, FileUp, Save, ShieldCheck, X } from "lucide-react";
import {
  examImportSchema,
  MAX_IMPORT_BYTES,
  type ImportPreview,
} from "@/modules/exams/domain/import-schema";
import { SECTIONS, type Question } from "@/modules/exams/domain/exam";
import { questionGroups } from "@/modules/exams/domain/question-groups";
import { Badge, Button, Notice } from "@/shared/components/ui";
import { api, errorMessage } from "@/shared/lib/api";
import { ShuffleSettings } from "@/modules/exams/presentation/shuffle-settings";
import { ImportQuestionEditor } from "./import-question-editor";

export function ExamImportForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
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
    if (!file && fileInput.current) fileInput.current.value = "";
  }

  async function inspect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) {
      setError("Vui lòng chọn file đề.");
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setError("File tối đa 3 MB.");
      return;
    }
    setLoading(true);
    setPreview(null);
    setReviewed(false);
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
  async function create(event: FormEvent) {
    event.preventDefault();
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
  function updateQuestion(id: string, patch: Partial<Question>) {
    if (!preview) return;
    const groupIds = new Set(
      questionGroups(preview.draft.questions)
        .find((group) => group.questions.some((q) => q.id === id))
        ?.questions.map((q) => q.id),
    );
    setPreview({
      ...preview,
      draft: {
        ...preview.draft,
        questions: preview.draft.questions.map((q) =>
          q.id === id
            ? { ...q, ...patch }
            : patch.context !== undefined && groupIds.has(q.id)
              ? { ...q, context: patch.context }
              : q,
        ),
      },
    });
    setReviewed(false);
  }
  return (
    <>
      <Link href="/admin/exams" className="text-link back-link">
        <ArrowLeft size={16} /> Quản lý đề
      </Link>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">THÊM VÀO BỘ ĐỀ</span>
          <h1>Import đề kiểm tra</h1>
          <p>Đọc file, kiểm tra nội dung và đáp án, rồi lưu thành đề mới.</p>
        </div>
      </div>
      <div className="import-upload-card">
        <div className="import-upload-heading">
          <FileUp size={25} />
          <div>
            <h2>Chọn file đề của thầy cô</h2>
            <p>
              Word (.docx) theo cấu trúc bốn phần và có bảng đáp án, hoặc JSON theo mẫu. Tối đa 3
              MB.
            </p>
          </div>
        </div>
        <form onSubmit={inspect} className="import-upload-form">
          <input
            ref={fileInput}
            className="sr-only"
            tabIndex={-1}
            aria-label="File đề kiểm tra"
            type="file"
            name="file"
            accept=".docx,.json"
            required
            disabled={loading}
            onChange={(event) => changeFile(event.target.files?.[0] ?? null)}
          />
          <div className="import-upload-actions">
            <Button
              type="button"
              variant="secondary"
              disabled={loading}
              onClick={() => fileInput.current?.click()}
            >
              Chọn file
            </Button>
            <Button type="submit" loading={loading} disabled={!selectedFile}>
              Đọc và xem trước
            </Button>
          </div>
          <div className="import-file-selection">
            <span className="import-file-name" title={selectedFile?.name} aria-live="polite">
              {selectedFile?.name ?? "Chưa chọn file"}
            </span>
            {selectedFile && (
              <Button
                type="button"
                variant="ghost"
                className="import-file-remove"
                aria-label="Bỏ file đã chọn"
                title="Bỏ file đã chọn"
                disabled={loading}
                onClick={() => changeFile(null)}
              >
                <X size={18} aria-hidden="true" />
              </Button>
            )}
          </div>
        </form>
        <a className="text-link" href="/api/admin/exams/import/template" download>
          <Download size={16} /> Tải mẫu JSON bốn dạng câu hỏi
        </a>
        <p className="input-help">
          Bản Word có công thức MathType cũ hoặc hình vẽ sẽ được đánh dấu để bổ sung mô tả trước khi
          tạo đề. Dùng thanh công thức để chỉnh trực tiếp trong nội dung câu hỏi và đáp án.
        </p>
      </div>
      {error && <Notice error>{error}</Notice>}
      {preview && (
        <form onSubmit={create}>
          <div className="import-metadata">
            <div className="panel-heading">
              <h2>Thông tin đề mới</h2>
              <Badge>{preview.draft.questions.length} câu và ý</Badge>
            </div>
            <div className="import-metadata-fields">
              <label>
                Tên đề
                <input
                  value={preview.draft.title}
                  maxLength={150}
                  required
                  onChange={(event) =>
                    setPreview({
                      ...preview,
                      draft: { ...preview.draft, title: event.target.value },
                    })
                  }
                  disabled={loading}
                />
              </label>
              <label>
                Mô tả đề / học kì
                <input
                  value={preview.draft.subtitle}
                  maxLength={250}
                  onChange={(event) =>
                    setPreview({
                      ...preview,
                      draft: { ...preview.draft, subtitle: event.target.value },
                    })
                  }
                  disabled={loading}
                />
              </label>
              <label>
                Thời gian (phút)
                <input
                  type="number"
                  min={1}
                  max={300}
                  required
                  value={preview.draft.durationMinutes}
                  onChange={(event) =>
                    setPreview({
                      ...preview,
                      draft: { ...preview.draft, durationMinutes: Number(event.target.value) },
                    })
                  }
                  disabled={loading}
                />
              </label>
            </div>
          </div>
          {preview.warnings.length > 0 && (
            <div className="import-source-warnings">
              <h2>Lưu ý khi đọc file gốc</h2>
              <ul>
                {preview.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="settings-note">
            <ShieldCheck size={20} />
            <p>
              Đề mới được lưu ở trạng thái <strong>ẩn</strong>. Chỉ học sinh bắt đầu sau khi thầy cô
              mở đề mới nhận được câu hỏi; đáp án luôn được chấm ở máy chủ.
            </p>
          </div>
          {SECTIONS.map((section, index) => (
            <section key={section.title} className="import-preview-section">
              <h2>
                Phần {index + 1}. {section.title} <span>{section.points} điểm</span>
              </h2>
              {preview.draft.questions
                .filter((q) => q.section === index + 1)
                .map((question) => (
                  <ImportQuestionEditor
                    key={question.id}
                    question={question}
                    onChange={(patch) => updateQuestion(question.id, patch)}
                    disabled={loading}
                  />
                ))}
            </section>
          ))}
          <div className="import-configuration">
            <ShuffleSettings
              value={preview.draft}
              onChange={(patch) =>
                setPreview({ ...preview, draft: { ...preview.draft, ...patch } })
              }
              disabled={loading}
            />
          </div>
          {validation && !validation.success && (
            <Notice error>
              <strong>Cần sửa trước khi tạo đề:</strong>
              <ul>
                {validation.error.issues.slice(0, 15).map((issue, index) => (
                  <li key={index}>
                    {issue.path[0] === "questions" && typeof issue.path[1] === "number"
                      ? `${preview.draft.questions[issue.path[1]]?.label}: `
                      : ""}
                    {issue.message}
                  </li>
                ))}
              </ul>
            </Notice>
          )}
          <div className="import-create-bar">
            <label className="review-confirm">
              <input
                type="checkbox"
                checked={reviewed}
                onChange={(event) => setReviewed(event.target.checked)}
                disabled={loading}
              />
              <span>Tôi đã kiểm tra nội dung, công thức, hình minh họa và đáp án từ file gốc.</span>
            </label>
            <Button type="submit" loading={loading} disabled={!reviewed || !validation?.success}>
              <Save size={17} /> Tạo đề kiểm tra
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
