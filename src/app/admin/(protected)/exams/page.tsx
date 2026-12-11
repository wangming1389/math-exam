import { managedExams } from "@/modules/exams/server";
import { ExamSettings } from "@/modules/admin/presentation/exam-settings";
export default async function ExamsPage() {
  return <ExamSettings exams={await managedExams()} />;
}
