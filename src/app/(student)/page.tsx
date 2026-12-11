import { SiteHeader } from "@/shared/components/site-header";
import { ExamCatalog } from "@/modules/exams/presentation/exam-catalog";
import { availableExams } from "@/modules/exams/server";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const exams = await availableExams();
  return (
    <>
      <SiteHeader />
      <main id="main" className="container catalog-page">
        <ExamCatalog exams={exams} />
      </main>
    </>
  );
}
