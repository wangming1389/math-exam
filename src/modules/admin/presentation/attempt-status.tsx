import type { AttemptSummary } from "@/modules/attempts/domain/attempt";
import { Badge } from "@/shared/components/ui";

export function AttemptStatus({
  attempt,
}: {
  attempt: Pick<AttemptSummary, "submittedAt" | "reviewed">;
}) {
  if (!attempt.submittedAt) return <Badge>Đang làm</Badge>;
  return attempt.reviewed ? (
    <Badge tone="green">Đã chấm</Badge>
  ) : (
    <Badge tone="amber">Chờ chấm tự luận</Badge>
  );
}
