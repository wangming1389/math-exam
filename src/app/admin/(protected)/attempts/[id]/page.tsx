import { AttemptReview } from "@/modules/admin/presentation/attempt-review";
export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AttemptReview key={id} id={id} />;
}
