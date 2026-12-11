"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  Clock3,
  CloudCheck,
  CloudUpload,
  Send,
  WifiOff,
  RefreshCw,
  LayoutGrid,
} from "lucide-react";
import type { StudentAttempt } from "../domain/attempt";
import { SECTIONS } from "@/modules/exams/domain/exam";
import { QuestionField } from "./question-field";
import { TrueFalseGroup } from "./true-false-group";
import { questionGroups } from "@/modules/exams/domain/question-groups";
import { Button, Badge, LoadingState, Logo, Notice } from "@/shared/components/ui";
import { Dialog } from "@/shared/components/dialog";
import { useExamSession } from "./use-exam-session";
import { formatScore, formatTime } from "@/shared/lib/format";
import { ThemeToggle } from "@/shared/components/theme-toggle";

export function ExamRoom({ id }: { id: string }) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const {
    attempt,
    answers,
    error,
    saveState,
    secondsLeft,
    showConfirm,
    setShowConfirm,
    submitting,
    conflict,
    load,
    save,
    changeAnswer,
  } = useExamSession(id);
  if (!attempt)
    return (
      <main id="main" className="container">
        {error ? (
          <div className="error-page">
            <Logo />
            <Notice error>{error}</Notice>
            <Button onClick={load}>Thử lại</Button>
            <Link href="/">Về trang chủ</Link>
          </div>
        ) : (
          <LoadingState text="Đang chuẩn bị bài làm của bạn…" />
        )}
      </main>
    );
  if (attempt.submittedAt) return <Result attempt={attempt} onRefresh={load} error={error} />;
  const answered = attempt.questions.filter((q) => answers[q.id]?.trim()).length;
  const disabled = submitting || secondsLeft === 0 || conflict;
  return (
    <>
      <header className="room-header">
        <div className="container room-header-inner">
          <Logo />
          <div className="room-title">
            <strong>{attempt.examTitle}</strong>
            <span>
              {attempt.studentName}, Lớp {attempt.studentClass}
            </span>
          </div>
          <div className="room-header-controls">
            <div
              className={`timer ${secondsLeft !== null && secondsLeft < 300 ? "timer-urgent" : ""}`}
              role="timer"
              aria-label={`Thời gian còn lại ${formatTime(secondsLeft ?? 0)}`}
            >
              <Clock3 size={19} />
              <span>{secondsLeft === null ? "--:--" : formatTime(secondsLeft)}</span>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main" className="container room-layout">
        <div className="room-content">
          <div className="room-intro">
            <h1>Làm bài kiểm tra</h1>
            <p>Chọn đáp án hoặc nhập bài giải. Bài làm được tự động lưu.</p>
          </div>
          {error && (
            <Notice error>
              {error}{" "}
              {conflict ? (
                <button className="inline-button" onClick={() => window.location.reload()}>
                  Tải lại trang
                </button>
              ) : (
                <button className="inline-button" onClick={() => void save(secondsLeft === 0)}>
                  Thử lại
                </button>
              )}
            </Notice>
          )}
          {secondsLeft === 0 && (
            <Notice>
              Đã hết thời gian làm bài. Hệ thống đang nộp các câu trả lời đã được lưu trên máy chủ.
            </Notice>
          )}
          {SECTIONS.map((section, index) => (
            <section className="question-section" key={section.title}>
              <div className="question-section-heading">
                <span className="section-number">0{index + 1}</span>
                <div>
                  <h2>
                    {section.title} <span>{section.points} điểm</span>
                  </h2>
                  <p>{section.description}</p>
                </div>
              </div>
              {questionGroups(attempt.questions.filter((q) => q.section === index + 1)).map(
                (group) =>
                  group.questions[0].kind === "true_false" ? (
                    <TrueFalseGroup
                      key={group.id}
                      label={group.label}
                      questions={group.questions}
                      answers={answers}
                      onChange={changeAnswer}
                      disabled={disabled}
                    />
                  ) : (
                    group.questions.map((question) => (
                      <QuestionField
                        key={question.id}
                        question={question}
                        value={answers[question.id] ?? ""}
                        onChange={(value) => changeAnswer(question.id, value)}
                        disabled={disabled}
                      />
                    ))
                  ),
              )}
            </section>
          ))}
          <section className="submit-panel">
            <div>
              <h2>Bạn đã sẵn sàng nộp bài?</h2>
              <p>
                Đã trả lời {answered}/{attempt.questions.length} câu và ý. Kiểm tra lại một lượt
                nhé.
              </p>
            </div>
            <Button onClick={() => setShowConfirm(true)} loading={submitting} disabled={disabled}>
              Nộp bài <Send size={17} />
            </Button>
          </section>
        </div>
        <aside className="room-sidebar">
          <div className={`navigator ${navigationOpen ? "navigator-mobile-open" : ""}`}>
            <div className="navigator-heading">
              <h2>Bài làm của bạn</h2>
              <span>
                {answered}/{attempt.questions.length}
              </span>
            </div>
            <div className="progress-track">
              <span style={{ width: `${(answered / attempt.questions.length) * 100}%` }} />
            </div>
            <button
              type="button"
              className="navigator-toggle"
              aria-expanded={navigationOpen}
              onClick={() => setNavigationOpen(!navigationOpen)}
            >
              <LayoutGrid size={16} /> {navigationOpen ? "Thu gọn câu hỏi" : "Đi đến câu hỏi"}
            </button>
            {SECTIONS.map((section, index) => (
              <div className="navigator-section" key={section.title}>
                <p>{section.title}</p>
                <div className="question-links">
                  {attempt.questions
                    .filter((q) => q.section === index + 1)
                    .map((q) => (
                      <a
                        key={q.id}
                        href={`#${q.id}`}
                        onClick={() => setNavigationOpen(false)}
                        className={answers[q.id]?.trim() ? "answered" : ""}
                        aria-label={`${q.label}, ${answers[q.id]?.trim() ? "đã trả lời" : "chưa trả lời"}`}
                      >
                        {q.label.replace("Câu ", "").replace("Bài ", "B")}
                      </a>
                    ))}
                </div>
              </div>
            ))}
            <div className="navigator-legend">
              <span>
                <i />
                Chưa trả lời
              </span>
              <span>
                <i className="done" />
                Đã trả lời
              </span>
            </div>
            <div
              className={`save-status ${saveState === "error" ? "save-error" : ""}`}
              role="status"
            >
              {saveState === "saved" ? (
                <CloudCheck size={17} />
              ) : saveState === "error" ? (
                <WifiOff size={17} />
              ) : (
                <CloudUpload size={17} />
              )}
              <span>
                {saveState === "saved"
                  ? "Đã lưu trên hệ thống"
                  : saveState === "saving"
                    ? "Đang lưu bài…"
                    : saveState === "error"
                      ? "Chưa lưu được. Sẽ thử lại."
                      : "Đang chờ lưu…"}
              </span>
            </div>
            <Button
              className="full-width"
              onClick={() => setShowConfirm(true)}
              disabled={disabled}
              loading={submitting}
            >
              Nộp bài <ArrowRight size={16} />
            </Button>
          </div>
          <p className="sidebar-note">
            Bạn có thể tải lại trang để tiếp tục. Thời gian vẫn được tính từ lúc bắt đầu.
          </p>
        </aside>
      </main>
      {showConfirm && (
        <Dialog title="Nộp bài làm?" onClose={() => setShowConfirm(false)} locked={submitting}>
          <p className="dialog-description">
            Bạn đã trả lời{" "}
            <strong>
              {answered}/{attempt.questions.length}
            </strong>{" "}
            câu và ý.
            {answered < attempt.questions.length &&
              ` Còn ${attempt.questions.length - answered} câu và ý chưa trả lời.`}{" "}
            Sau khi nộp, bạn sẽ không thể chỉnh sửa.
          </p>
          {error && <Notice error>{error}</Notice>}
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setShowConfirm(false)} disabled={submitting}>
              Xem lại bài
            </Button>
            <Button onClick={() => void save(true)} loading={submitting}>
              Xác nhận nộp <Send size={16} />
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Result({
  attempt,
  onRefresh,
  error,
}: {
  attempt: StudentAttempt;
  onRefresh: () => Promise<void>;
  error: string;
}) {
  const [loading, setLoading] = useState(false);
  async function refresh() {
    setLoading(true);
    await onRefresh();
    setLoading(false);
  }
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />
          <div className="header-actions">
            <ThemeToggle />
            <Link href="/" className="text-link">
              <ArrowLeft size={16} /> Danh sách đề
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="result-page container">
        <span className="result-icon">
          <CheckCheck size={34} />
        </span>
        <Badge tone="green">
          {attempt.submissionReason === "timeout"
            ? "Đã tự nộp khi hết giờ"
            : "Đã nộp bài thành công"}
        </Badge>
        <h1>Kết quả bài làm</h1>
        <p>
          {attempt.studentName}, Lớp {attempt.studentClass}
          <br />
          {attempt.examTitle}
        </p>
        <div className="result-score">
          <span>{attempt.reviewed ? "Tổng điểm" : "Điểm chấm tự động"}</span>
          <div>
            <strong>{formatScore(attempt.score)}</strong>
            <span>/ {attempt.reviewed ? "10" : "7"}</span>
          </div>
          <p>
            {attempt.reviewed ? (
              <>
                <Check size={16} /> Đã chấm xong phần tự luận
              </>
            ) : (
              "Máy đã chấm xong phần khách quan (7 điểm)."
            )}
          </p>
        </div>
        <p className="result-note">
          {attempt.reviewed
            ? "Điểm tổng gồm phần khách quan và tự luận."
            : "Phần tự luận (3 điểm) đang chờ chấm riêng. Bạn có thể quay lại trang này để xem điểm tổng sau khi cập nhật."}
        </p>
        {error && <Notice error>{error}</Notice>}
        <div className="result-actions">
          <Link href="/" className="button button-primary">
            Về danh sách đề <ArrowRight size={17} />
          </Link>
          {!attempt.reviewed && (
            <Button variant="secondary" onClick={refresh} loading={loading}>
              <RefreshCw size={16} /> Cập nhật điểm
            </Button>
          )}
        </div>
      </main>
    </>
  );
}
