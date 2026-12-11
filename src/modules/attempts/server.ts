import "server-only";
import { randomUUID, randomInt } from "node:crypto";
import { examForAttempt } from "@/modules/exams/server";
import * as repository from "./infrastructure/attempt-repository";
import { createAttemptService } from "./application/attempt-service";

/** Composition root: concrete adapters are wired once, outside the use cases. */
const service = createAttemptService({
  repository,
  examForAttempt,
  newId: randomUUID,
  nextIndex: randomInt,
});
export const {
  startAttempt,
  loadStudentAttempt,
  saveStudentAnswers,
  submitStudentAttempt,
  adminAttempts,
  adminAttempt,
  reviewAttempt,
} = service;
export { startSchema, answersSchema, reviewSchema } from "./application/attempt-service";
