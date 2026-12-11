import type { Attempt } from "../../src/modules/attempts/domain/attempt";
import { fixtureExams } from "./exams";

export function fixtureAttempt(overrides: Partial<Attempt> = {}): Attempt {
  return {
    id: "96d5fd77-e31b-44fb-b0b3-c3946dab1a2c",
    examId: fixtureExams[0].id,
    examTitle: fixtureExams[0].title,
    ownerHash: "student-owner-hash",
    studentName: "Test student",
    studentClass: "9-TEST",
    questions: structuredClone(fixtureExams[0].questions),
    answers: {},
    startedAt: "2026-01-01T00:00:00.000Z",
    deadlineAt: "2026-01-01T01:30:00.000Z",
    serverNow: "2026-01-01T00:30:00.000Z",
    submittedAt: null,
    submissionReason: null,
    grades: null,
    score: null,
    reviewed: false,
    revision: 0,
    ...overrides,
  };
}
