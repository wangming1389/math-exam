import type { Attempt, StudentAttempt } from "./attempt";
import { publicQuestions } from "@/modules/exams/domain/exam";
import { objectiveGrades, scoreOf } from "./grading";

function visibleScore(attempt: Attempt): number | null {
  if (attempt.reviewed) return attempt.score;
  if (!attempt.grades) return null;
  return scoreOf(objectiveGrades(attempt.questions, attempt.grades));
}

export function studentView(attempt: Attempt): StudentAttempt {
  return {
    id: attempt.id,
    examTitle: attempt.examTitle,
    studentName: attempt.studentName,
    studentClass: attempt.studentClass,
    questions: attempt.submittedAt ? [] : publicQuestions(attempt.questions),
    answers: attempt.submittedAt ? {} : attempt.answers,
    startedAt: attempt.startedAt,
    deadlineAt: attempt.deadlineAt,
    submittedAt: attempt.submittedAt,
    submissionReason: attempt.submissionReason,
    score: visibleScore(attempt),
    reviewed: attempt.reviewed,
    revision: attempt.revision,
    serverNow: attempt.serverNow,
  };
}
