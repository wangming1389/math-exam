import type { Question, PublicQuestion } from "@/modules/exams/domain/exam";
import type { Answers, Grade } from "./grading";

export interface Attempt {
  id: string;
  examId: string;
  examTitle: string;
  ownerHash: string;
  studentName: string;
  studentClass: string;
  questions: Question[];
  answers: Answers;
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  submissionReason: "manual" | "timeout" | null;
  grades: Grade[] | null;
  score: number | null;
  reviewed: boolean;
  revision: number;
  serverNow: string;
}

export interface StudentAttempt {
  id: string;
  examTitle: string;
  studentName: string;
  studentClass: string;
  questions: PublicQuestion[];
  answers: Answers;
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  submissionReason: "manual" | "timeout" | null;
  score: number | null;
  reviewed: boolean;
  revision: number;
  serverNow: string;
}

export type AttemptSummary = Pick<
  Attempt,
  | "id"
  | "examTitle"
  | "studentName"
  | "studentClass"
  | "startedAt"
  | "submittedAt"
  | "deadlineAt"
  | "reviewed"
  | "score"
>;

export type AdminAttempt = Omit<Attempt, "ownerHash">;

export interface AttemptStatistics {
  total: number;
  active: number;
  pending: number;
  reviewed: number;
  average: number | null;
}

export interface AttemptList {
  items: AttemptSummary[];
  total: number;
  page: number;
  stats: AttemptStatistics;
}
