import type { Question } from "@/modules/exams/domain/exam";

export type Answers = Record<string, string>;
export interface Grade {
  questionId: string;
  points: number | null;
  correct: boolean | null;
  feedback: string;
}

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/,/g, ".")
    .replace(/−/g, "-");
}

export function matchesAnswer(answer: string, accepted: string[]): boolean {
  const normalized = normalizeAnswer(answer);
  if (!normalized) return false;
  return accepted.some((value) => {
    const expected = normalizeAnswer(value);
    if (expected === normalized) return true;
    const numeric = /^[-+]?\d+(\.\d+)?$/;
    return (
      numeric.test(expected) &&
      numeric.test(normalized) &&
      Math.abs(Number(expected) - Number(normalized)) < 1e-8
    );
  });
}

export function gradeObjective(questions: Question[], answers: Answers): Grade[] {
  return questions.map((question) => {
    if (question.kind === "essay")
      return { questionId: question.id, points: null, correct: null, feedback: "" };
    const correct = matchesAnswer(answers[question.id] ?? "", question.acceptedAnswers);
    return {
      questionId: question.id,
      points: correct ? question.points : 0,
      correct,
      feedback: "",
    };
  });
}

export function scoreOf(grades: Grade[]): number {
  return Math.round(grades.reduce((total, grade) => total + (grade.points ?? 0), 0) * 100) / 100;
}

export function objectiveGrades(questions: readonly Question[], grades: readonly Grade[]): Grade[] {
  const objectiveIds = new Set(
    questions.filter((question) => question.kind !== "essay").map((question) => question.id),
  );
  return grades.filter((grade) => objectiveIds.has(grade.questionId));
}

export function isComplete(grades: Grade[]): boolean {
  return grades.every((grade) => grade.points !== null);
}
