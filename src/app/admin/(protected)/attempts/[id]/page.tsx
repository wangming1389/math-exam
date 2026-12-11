import { AttemptReview } from "@/modules/admin/presentation/attempt-review";
export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  return <AttemptReview id={(await params).id} />;
}
