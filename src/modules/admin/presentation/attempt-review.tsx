"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, Save, UserRound, FileText } from "lucide-react";
import { objectiveGrades } from "@/modules/attempts/domain/grading";
import type { AdminAttempt } from "@/modules/attempts/domain/attempt";
import { SECTIONS } from "@/modules/exams/domain/exam";
import { Button, LoadingState, Notice } from "@/shared/components/ui";
import { api, errorMessage } from "@/shared/lib/api";
import { formatDate, formatScore } from "@/shared/lib/format";
import { AttemptStatus } from "./attempt-status";

import { ReviewQuestion, type ReviewItem } from "./review-question";
export function AttemptReview({ id }: { id: string }) {
  const [attempt, setAttempt] = useState<AdminAttempt | null>(null);
  const [reviews, setReviews] = useState<Record<string, ReviewItem>>({});
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    try {
      const data = await api<AdminAttempt>(`/api/admin/attempts/${id}`);
      setAttempt(data);
      setReviews(
        Object.fromEntries(
          data.questions
            .filter((q) => q.kind === "essay")
            .map((q) => {
              const grade = data.grades?.find((g) => g.questionId === q.id);
              return [
                q.id,
                {
                  points: grade?.points == null ? "" : String(grade.points),
                  feedback: grade?.feedback ?? "",
                },
              ];
            }),
        ),
      );
    } catch (error) {
      setError(errorMessage(error));
    }
  }, [id]);
  useEffect(() => {
    // Synchronize this route with the authenticated remote submission.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!attempt) return;
    setLoading(true);
    setError("");
    setSaved(false);
    try {
      const data = await api<AdminAttempt>(`/api/admin/attempts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          revision: attempt.revision,
          items: Object.entries(reviews).map(([questionId, item]) => ({
            questionId,
            points: item.points === "" ? null : Number(item.points),
            feedback: item.feedback,
          })),
        }),
      });
      setAttempt(data);
      setSaved(true);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }
  function update(id: string, key: keyof ReviewItem, value: string) {
    setReviews((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
    setSaved(false);
  }
  if (!attempt) return <>{error ? <Notice error>{error}</Notice> : <LoadingState />}</>;
  const objective = objectiveGrades(attempt.questions, attempt.grades ?? []);
  const correct = objective.filter((grade) => grade.correct).length;
  return (
    <>
      <Link href="/admin" className="text-link back-link">
        <ArrowLeft size={16} /> Tất cả bài làm
      </Link>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">CHI TIẾT BÀI LÀM</span>
          <h1>{attempt.studentName}</h1>
          <p>
            Lớp {attempt.studentClass}
            <br />
            {attempt.examTitle}
          </p>
        </div>
        <AttemptStatus attempt={attempt} />
      </div>
      <div className="review-summary">
        <div>
          <UserRound size={19} />
          <span>
            Học sinh
            <strong>
              {attempt.studentName}, {attempt.studentClass}
            </strong>
          </span>
        </div>
        <div>
          <Clock3 size={19} />
          <span>
            Bắt đầu / nộp
            <strong>
              {formatDate(attempt.startedAt)} / {formatDate(attempt.submittedAt)}
            </strong>
          </span>
        </div>
        <div>
          <FileText size={19} />
          <span>
            {attempt.reviewed ? "Tổng điểm / 10" : "Điểm tạm tính / 10"}
            <strong className="review-score">{formatScore(attempt.score)}</strong>
          </span>
        </div>
      </div>
      {!attempt.submittedAt && (
        <Notice>
          Học sinh đang làm bài. Đáp án hiển thị là phần đã tự lưu. Hãy quay lại sau khi học sinh
          nộp để chấm điểm.
        </Notice>
      )}
      {attempt.submissionReason === "timeout" && (
        <p className="input-help">
          Bài được tự nộp khi hết giờ, sử dụng các câu trả lời đã lưu trước thời hạn.
        </p>
      )}
      <form onSubmit={submit}>
        <div className="review-toolbar">
          <div className="filter-tabs" aria-label="Lọc câu hỏi">
            <button
              type="button"
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              Tất cả
            </button>
            <button
              type="button"
              className={filter === "wrong" ? "active" : ""}
              onClick={() => setFilter("wrong")}
            >
              Câu sai ({objective.filter((g) => !g.correct).length})
            </button>
            <button
              type="button"
              className={filter === "essay" ? "active" : ""}
              onClick={() => setFilter("essay")}
            >
              Tự luận
            </button>
          </div>
          {attempt.submittedAt && (
            <span className="muted">
              Đúng {correct}/{objective.length} ý khách quan
            </span>
          )}
        </div>
        {SECTIONS.map((section, index) => {
          const questions = attempt.questions.filter(
            (q) =>
              q.section === index + 1 &&
              (filter === "all" ||
                (filter === "essay"
                  ? q.kind === "essay"
                  : q.kind !== "essay" &&
                    attempt.grades?.find((g) => g.questionId === q.id)?.correct === false)),
          );
          if (!questions.length) return null;
          return (
            <section className="review-section" key={section.title}>
              <h2>
                {section.title} <span>{section.points} điểm</span>
              </h2>
              {questions.map((question) => (
                <ReviewQuestion
                  key={question.id}
                  question={question}
                  grade={attempt.grades?.find((grade) => grade.questionId === question.id)}
                  answer={attempt.answers[question.id]}
                  review={reviews[question.id]}
                  submitted={Boolean(attempt.submittedAt)}
                  loading={loading}
                  onReviewChange={(key, value) => update(question.id, key, value)}
                />
              ))}
            </section>
          );
        })}
        {attempt.submittedAt && (
          <div className="review-save-bar">
            <div>
              <strong>
                {Object.values(reviews).filter((item) => item.points !== "").length}/
                {Object.keys(reviews).length} ý tự luận đã chấm
              </strong>
              <p>Điểm tổng được cập nhật khi lưu. Có thể lưu phần đã chấm và tiếp tục sau.</p>
              {error && <Notice error>{error}</Notice>}
              {saved && <Notice>Đã lưu điểm và nhận xét.</Notice>}
            </div>
            <Button type="submit" loading={loading}>
              <Save size={17} /> Lưu điểm và nhận xét
            </Button>
          </div>
        )}
      </form>
    </>
  );
}
