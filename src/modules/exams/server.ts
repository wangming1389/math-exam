import "server-only";
import { randomUUID } from "node:crypto";
import * as repository from "./infrastructure/exam-repository";
import { parseWordExam } from "./infrastructure/word-exam-parser";
import { createExamService } from "./application/exam-service";
import { createImportService } from "./application/import-service";

export const { availableExams, managedExams, examForAttempt, configureExam } =
  createExamService(repository);
export const { previewImport, createImportedExam } = createImportService({
  createExam: repository.createExam,
  parseWordExam,
  newId: randomUUID,
});
export { MAX_IMPORT_BYTES } from "./domain/import-schema";
export { exampleExam } from "./application/import-template";
