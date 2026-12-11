"use client";
import { SelectField } from "@/shared/components/form-controls";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AttemptStatus } from "./attempt-status";
import { ArrowUpRight, Search, RefreshCw, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import type { AttemptList } from "@/modules/attempts/domain/attempt";
import { Badge, Button, LoadingState, Notice } from "@/shared/components/ui";
import { api, errorMessage } from "@/shared/lib/api";
import { formatDate, formatScore } from "@/shared/lib/format";

export function Dashboard() {
  const [data, setData] = useState<AttemptList | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const result = await api<AttemptList>(
          `/api/admin/attempts?${new URLSearchParams({ search: query, status, page: String(page) })}`,
          { signal },
        );
        setData(result);
      } catch (error) {
        if (!signal?.aborted) setError(errorMessage(error));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [query, status, page],
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    // Start the remote subscription; subsequent updates are driven by its polling timer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(controller.signal);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void load(controller.signal);
    }, 30_000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [load]);
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h1>Kết quả bài làm</h1>
          <p>Xem điểm chấm tự động và chấm phần tự luận.</p>
        </div>
        <Button variant="secondary" onClick={() => void load()} loading={loading}>
          <RefreshCw size={16} /> Làm mới
        </Button>
      </div>
      <div className="stat-grid">
        <Stat label="Tổng lượt làm bài" value={String(data?.stats.total ?? "—")} />
        <Stat label="Đang làm bài" value={String(data?.stats.active ?? "—")} />
        <Stat label="Chờ chấm tự luận" value={String(data?.stats.pending ?? "—")} amber />
        <Stat label="Điểm trung bình" value={formatScore(data?.stats.average ?? null)} />
      </div>
      <section className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Danh sách bài làm</h2>
            <p>Tự cập nhật mỗi 30 giây khi mở trang.</p>
          </div>
          <Badge>{data?.total ?? 0} bài làm</Badge>
        </div>
        <div className="table-toolbar">
          <label className="search-field">
            <Search size={18} />
            <input
              aria-label="Tìm theo tên, lớp hoặc đề"
              placeholder="Tìm tên học sinh, lớp hoặc đề…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <SelectField
            aria-label="Lọc trạng thái"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang làm bài</option>
            <option value="pending">Chờ chấm tự luận</option>
            <option value="reviewed">Đã chấm xong</option>
          </SelectField>
        </div>
        {error && <Notice error>{error}</Notice>}
        {!data && loading ? (
          <LoadingState />
        ) : data?.items.length ? (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Học sinh</th>
                    <th>Đề kiểm tra</th>
                    <th>Thời gian</th>
                    <th>Trạng thái</th>
                    <th>Điểm tạm tính / 10</th>
                    <th>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="student-cell">
                          <span className="student-avatar">
                            {item.studentName.trim().split(/\s+/).at(-1)?.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>{item.studentName}</strong>
                            <small>Lớp {item.studentClass}</small>
                          </div>
                        </div>
                      </td>
                      <td>{item.examTitle}</td>
                      <td>
                        <span className="table-date">
                          {formatDate(item.submittedAt ?? item.startedAt)}
                        </span>
                        <small>{item.submittedAt ? "Đã nộp" : "Bắt đầu"}</small>
                      </td>
                      <td>
                        <AttemptStatus attempt={item} />
                      </td>
                      <td className="score-cell">
                        {formatScore(item.score)}
                        <small>/10</small>
                      </td>
                      <td>
                        <Link
                          href={`/admin/attempts/${item.id}`}
                          className="table-detail"
                          aria-label={`Xem bài của ${item.studentName}`}
                        >
                          Xem bài <ArrowUpRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                Trang {page} / {Math.max(1, Math.ceil(data.total / 20))}, {data.total} bài làm
              </span>
              <div>
                <Button
                  variant="secondary"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage(page - 1)}
                  aria-label="Trang trước"
                >
                  <ChevronLeft size={17} />
                </Button>
                <Button
                  variant="secondary"
                  disabled={page * 20 >= data.total || loading}
                  onClick={() => setPage(page + 1)}
                  aria-label="Trang sau"
                >
                  <ChevronRight size={17} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <Inbox size={34} />
            <h3>
              {query || status !== "all" ? "Chưa tìm thấy bài làm phù hợp" : "Chưa có bài làm nào"}
            </h3>
            <p>
              {query || status !== "all"
                ? "Thử đổi từ khóa hoặc bộ lọc."
                : "Bài làm của học sinh sẽ xuất hiện tại đây khi các em bắt đầu."}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
function Stat({ label, value, amber }: { label: string; value: string; amber?: boolean }) {
  return (
    <div className={`stat-card ${amber ? "stat-amber" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
