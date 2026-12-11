import { ApplicationError } from "@/shared/lib/application-error";
import type { ExamConfiguration } from "../domain/exam";
import type { ExamRepository } from "./ports";

export function createExamService(repository: ExamRepository) {
  async function availableExams() {
    return repository.listExams();
  }
  async function managedExams() {
    return repository.listExams(true);
  }
  async function examForAttempt(id: string) {
    const exam = await repository.findExam(id);
    if (!exam?.published)
      throw new ApplicationError("Đề này hiện chưa mở. Vui lòng chọn đề khác.", "not_found");
    return exam;
  }
  async function configureExam(id: string, configuration: ExamConfiguration) {
    if (!(await repository.updateExam(id, configuration)))
      throw new ApplicationError("Không tìm thấy đề.", "not_found");
  }
  return { availableExams, managedExams, examForAttempt, configureExam };
}
