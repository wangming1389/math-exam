"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCheck, RefreshCw } from "lucide-react";
import type { StudentAttempt } from "../domain/attempt";
import { Button, Badge, Notice } from "@/shared/components/ui";
import { Logo } from "@/shared/components/logo";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { formatScore } from "@/shared/lib/format";

export function AttemptResult({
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
