import { redirect } from "next/navigation";
import { isAdmin } from "@/modules/auth/server";
import { managedExams } from "@/modules/exams/server";
import { ExamSettings } from "@/modules/admin/presentation/exam-settings";
export default async function ExamsPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  return <ExamSettings exams={await managedExams()} />;
}
