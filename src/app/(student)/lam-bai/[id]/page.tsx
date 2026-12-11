import type { Metadata } from "next";
import { ExamRoom } from "@/modules/attempts/presentation/exam-room";
export const metadata: Metadata = {
  title: "Phòng làm bài",
  robots: { index: false, follow: false },
};
export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExamRoom key={id} id={id} />;
}
