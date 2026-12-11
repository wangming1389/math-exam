"use client";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Clock3, FileText, BookOpen } from "lucide-react";
import type { ExamSummary } from "../domain/exam";
import type { StudentAttempt } from "@/modules/attempts/domain/attempt";
import { Button, Notice } from "@/shared/components/ui";
import { Dialog } from "@/shared/components/dialog";
import { api, errorMessage } from "@/shared/lib/api";
import { ExamMetadata } from "./exam-metadata";

export function ExamCatalog({ exams }: { exams: ExamSummary[] }) {
  const [selected, setSelected] = useState<ExamSummary | null>(null);
  const stored = useSyncExternalStore(subscribeToStorage, readActiveAttempt, () => null);
  const resume = parseActiveAttempt(stored);
  return (
    <>
      {resume && (
        <div className="resume-card">
          <div>
            <strong>Bạn còn một bài làm đang mở</strong>
            <p>{resume.title}</p>
          </div>
          <Link className="text-link" href={`/lam-bai/${resume.id}`}>
            Tiếp tục <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <div className="section-heading">
        <div>
          <h1>Đề kiểm tra</h1>
          <p>Chọn đề để bắt đầu làm bài.</p>
        </div>
        <span className="catalog-count">{exams.length} đề</span>
      </div>
      <div className="exam-grid">
        {exams.map((exam) => (
          <article key={exam.id} className="exam-card">
            <h2>{exam.title}</h2>
            <ExamMetadata subtitle={exam.subtitle} />
            <div className="exam-meta">
              <span>
                <Clock3 size={16} /> {exam.durationMinutes} phút
              </span>
              <span>
                <FileText size={16} /> {exam.questionCount} câu và bài
              </span>
              <span>10 điểm</span>
            </div>
            <div className="exam-card-bottom">
              <span>Trắc nghiệm và tự luận</span>
              <Button onClick={() => setSelected(exam)}>
                Làm bài <ArrowRight size={16} />
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!exams.length && (
        <div className="empty-state">
          <BookOpen size={30} />
          <h2>Chưa có đề kiểm tra</h2>
          <p>Đề mới sẽ xuất hiện tại đây khi được mở.</p>
        </div>
      )}
      <p className="catalog-note">
        Phần trắc nghiệm, đúng/sai và trả lời ngắn được máy chấm ngay khi nộp bài. Phần tự luận được
        chấm riêng.
      </p>
      {selected && <StartDialog exam={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
function readActiveAttempt() {
  try {
    return localStorage.getItem("math-active-attempt");
  } catch {
    return null;
  }
}
function parseActiveAttempt(value: string | null): { id: string; title: string } | null {
  try {
    const parsed = JSON.parse(value ?? "null");
    return parsed && typeof parsed.id === "string" && typeof parsed.title === "string"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function StartDialog({ exam, onClose }: { exam: ExamSummary; onClose: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const attempt = await api<StudentAttempt>("/api/attempts", {
        method: "POST",
        body: JSON.stringify({
          examId: exam.id,
          studentName: form.get("name"),
          studentClass: form.get("class"),
        }),
      });
      try {
        localStorage.setItem(
          "math-active-attempt",
          JSON.stringify({ id: attempt.id, title: exam.title }),
        );
      } catch {
        /* Optional. */
      }
      router.push(`/lam-bai/${attempt.id}`);
    } catch (error) {
      setError(errorMessage(error));
      setLoading(false);
    }
  }
  return (
    <Dialog title="Bắt đầu làm bài" onClose={onClose} locked={loading}>
      <p className="dialog-description">
        {exam.title}, {exam.durationMinutes} phút. Thời gian bắt đầu tính khi bạn nhấn vào nút bên
        dưới.
      </p>
      <form onSubmit={start} className="form-stack">
        <label>
          Họ và tên
          <input
            name="name"
            placeholder="Ví dụ: Nguyễn Minh Anh"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            autoFocus
            disabled={loading}
          />
        </label>
        <label>
          Lớp
          <input
            name="class"
            placeholder="Ví dụ: 9A1"
            autoComplete="off"
            maxLength={40}
            required
            disabled={loading}
          />
        </label>
        <div className="mini-note">
          <Clock3 size={17} />
          <span>Hết giờ, hệ thống tự nộp phần đã lưu. Bạn có thể nộp sớm khi hoàn thành.</span>
        </div>
        {error && <Notice error>{error}</Notice>}
        <Button type="submit" loading={loading} className="full-width">
          Bắt đầu làm bài <ArrowRight size={17} />
        </Button>
      </form>
    </Dialog>
  );
}
