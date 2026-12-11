"use client";
import { useRef } from "react";
import { Download, FileUp, X } from "lucide-react";
import { Button } from "@/shared/components/ui";

export function ExamFileUpload({
  selectedFile,
  loading,
  onChange,
  onInspect,
}: {
  selectedFile: File | null;
  loading: boolean;
  onChange: (file: File | null) => void;
  onInspect: () => Promise<void>;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <div className="import-upload-card">
      <div className="import-upload-heading">
        <FileUp size={25} />
        <div>
          <h2>Chọn file đề của thầy cô</h2>
          <p>
            Word (.docx) theo cấu trúc bốn phần và có bảng đáp án, hoặc JSON theo mẫu. Tối đa 3 MB.
          </p>
        </div>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onInspect();
        }}
        className="import-upload-form"
      >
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
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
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
              onClick={() => {
                if (fileInput.current) fileInput.current.value = "";
                onChange(null);
              }}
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
  );
}
