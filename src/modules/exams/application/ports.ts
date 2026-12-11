import type { Exam, ExamConfiguration, ExamSummary } from "../domain/exam";
import type { ImportPreview } from "../domain/import-schema";

export interface ExamRepository {
  listExams(admin?: boolean): Promise<ExamSummary[]>;
  findExam(id: string): Promise<Exam | undefined>;
  updateExam(id: string, configuration: ExamConfiguration): Promise<boolean>;
  createExam(exam: Exam): Promise<void>;
}

export interface ImportDependencies {
  createExam(exam: Exam): Promise<void>;
  parseWordExam(bytes: Uint8Array, filename: string): ImportPreview;
  newId(): string;
}
