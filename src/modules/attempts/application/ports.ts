import type { Exam } from "@/modules/exams/domain/exam";
import type { Attempt, AttemptList } from "../domain/attempt";
import type { Answers, Grade } from "../domain/grading";

export interface AttemptRepository {
  findAttempt(id: string): Promise<Attempt | undefined>;
  createAttempt(
    id: string,
    owner: string,
    name: string,
    studentClass: string,
    exam: Exam,
  ): Promise<void>;
  saveAnswers(id: string, owner: string, answers: Answers, revision: number): Promise<boolean>;
  submitAttempt(
    attempt: Attempt,
    answers: Answers,
    grades: Grade[],
    score: number,
    timeout: boolean,
  ): Promise<boolean>;
  expiredAttemptIds(): Promise<string[]>;
  listAttempts(search: string, status: string, page: number): Promise<AttemptList>;
  saveReview(
    id: string,
    grades: Grade[],
    score: number,
    revision: number,
    complete: boolean,
  ): Promise<boolean>;
}

export interface AttemptDependencies {
  repository: AttemptRepository;
  examForAttempt(id: string): Promise<Exam>;
  newId(): string;
  nextIndex(max: number): number;
}
