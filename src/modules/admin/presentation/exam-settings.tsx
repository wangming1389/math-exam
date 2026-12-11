"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Clock3, Save, Info, Upload } from "lucide-react";
import type { ExamSummary } from "@/modules/exams/domain/exam";
import { Badge, Button, Notice } from "@/shared/components/ui";
import { api, errorMessage } from "@/shared/lib/api";
import { SwitchField } from "@/shared/components/form-controls";
import { ShuffleSettings } from "@/modules/exams/presentation/shuffle-settings";
import { ExamMetadata } from "@/modules/exams/presentation/exam-metadata";

export function ExamSettings({ exams }: { exams: ExamSummary[] }) {
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h1>Quản lý đề kiểm tra</h1>
          <p>Cấu hình thời gian, xáo trộn và mở đề cho học sinh.</p>
        </div>
        <Link href="/admin/exams/import" className="button button-primary">
          <Upload size={17} />
          Import đề mới
        </Link>
      </div>
      <div className="settings-note">
        <Info size={20} />
        <p>
          Thay đổi chỉ áp dụng cho <strong>lượt làm bài mới</strong>. Học sinh đang làm tiếp tục
          theo đề và thời gian lúc bắt đầu.
        </p>
      </div>
      <div className="settings-grid">
        {exams.map((exam) => (
          <ExamSetting key={exam.id} exam={exam} />
        ))}
      </div>
      <div className="admin-info-card">
        <h3>Cấu trúc mỗi đề (10 điểm)</h3>
        <p>Phần nhiều lựa chọn: 3 điểm. Đúng/sai: 2 điểm. Trả lời ngắn: 2 điểm. Tự luận: 3 điểm.</p>
        <p>Hệ thống chấm phần khách quan. Giáo viên chấm tự luận trong trang chi tiết bài làm.</p>
      </div>
    </>
  );
}
function ExamSetting({ exam }: { exam: ExamSummary }) {
  const [duration, setDuration] = useState(String(exam.durationMinutes));
  const [published, setPublished] = useState(exam.published);
  const [savedPublished, setSavedPublished] = useState(exam.published);
  const [shuffleQuestions, setShuffleQuestions] = useState(exam.shuffleQuestions);
  const [shuffleOptions, setShuffleOptions] = useState(exam.shuffleOptions);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function save(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      await api(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          durationMinutes: Number(duration),
          published,
          shuffleQuestions,
          shuffleOptions,
        }),
      });
      setMessage("Đã lưu cấu hình đề.");
      setSavedPublished(published);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }
  return (
    <form className="settings-card" onSubmit={save}>
      <div className="settings-card-heading">
        <h2>{exam.title}</h2>
        <Badge tone={savedPublished ? "green" : "neutral"}>
          {savedPublished ? "Đang mở" : "Đang ẩn"}
        </Badge>
      </div>
      <ExamMetadata subtitle={exam.subtitle} />
      <div className="settings-divider" />
      <label className="duration-label">
        <span>
          <Clock3 size={17} /> Thời gian làm bài
        </span>
        <div>
          <input
            aria-label={`Thời gian ${exam.title}`}
            type="number"
            min={1}
            max={300}
            step={1}
            required
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            disabled={loading}
          />
          <span>phút</span>
        </div>
        <small>Mặc định 90 phút, cho phép 1–300 phút</small>
      </label>
      <ShuffleSettings
        value={{ shuffleQuestions, shuffleOptions }}
        onChange={(patch) => {
          if (patch.shuffleQuestions !== undefined) setShuffleQuestions(patch.shuffleQuestions);
          if (patch.shuffleOptions !== undefined) setShuffleOptions(patch.shuffleOptions);
        }}
        disabled={loading}
      />
      <SwitchField
        label="Mở đề cho học sinh"
        description="Hiển thị đề trong góc luyện tập"
        checked={published}
        onChange={setPublished}
        disabled={loading}
      />
      {error && <Notice error>{error}</Notice>}
      {message && <Notice>{message}</Notice>}
      <Button type="submit" loading={loading} className="full-width">
        <Save size={17} /> Lưu thay đổi
      </Button>
    </form>
  );
}
