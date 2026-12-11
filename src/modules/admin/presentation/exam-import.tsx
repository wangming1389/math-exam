"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Notice } from "@/shared/components/ui";
import { useExamImport } from "./use-exam-import";
import { ExamFileUpload } from "./exam-file-upload";
import { ExamDraftEditor } from "./exam-draft-editor";

export function ExamImportForm() {
  const state = useExamImport();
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
      <ExamFileUpload
        selectedFile={state.selectedFile}
        loading={state.loading}
        onChange={state.changeFile}
        onInspect={state.inspect}
      />
      {state.error && <Notice error>{state.error}</Notice>}
      {state.preview && (
        <ExamDraftEditor
          preview={state.preview}
          loading={state.loading}
          reviewed={state.reviewed}
          validation={state.validation}
          onCreate={state.create}
          onUpdate={state.updateDraft}
          onUpdateQuestion={state.updateQuestion}
          onReviewedChange={state.setReviewed}
        />
      )}
    </>
  );
}
