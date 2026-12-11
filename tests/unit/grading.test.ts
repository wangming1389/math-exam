import { describe, expect, it } from "vitest";
import {
  gradeObjective,
  isComplete,
  matchesAnswer,
  normalizeAnswer,
  scoreOf,
} from "@/modules/attempts/domain/grading";
import { publicQuestions } from "@/modules/exams/domain/exam";
import { fixtureExams } from "../fixtures/exams";
import { existsSync, readFileSync } from "node:fs";
import type { Exam } from "@/modules/exams/domain/exam";
import katex from "katex";

describe("Vietnamese short-answer grading", () => {
  it.each(["50,2", " 50.2 ", "50,20", "050.200", "+50.2"])(
    "accepts equivalent decimal %s",
    (answer) => {
      expect(matchesAnswer(answer, ["50.2"])).toBe(true);
    },
  );
  it.each(["", " ", "50.24", "50,2m2", "5e1", "Infinity", "NaN"])(
    "rejects incomplete or incorrect answer %s",
    (answer) => {
      expect(matchesAnswer(answer, ["50.2"])).toBe(false);
    },
  );
  it("normalizes Unicode minus, case and whitespace", () => {
    expect(normalizeAnswer(" −４ ")).toBe("-4");
    expect(matchesAnswer(" a ", ["A"])).toBe(true);
  });
});

const localImports: Exam[] = existsSync("private/exams.json")
  ? JSON.parse(readFileSync("private/exams.json", "utf8"))
  : [];
describe.each([...fixtureExams, ...localImports])("$title", (exam) => {
  const answers = Object.fromEntries(
    exam.questions.filter((q) => q.kind !== "essay").map((q) => [q.id, q.acceptedAnswers[0]]),
  );
  it("has the source structure and a 10-point total", () => {
    expect(exam.questions).toHaveLength(29);
    expect(new Set(exam.questions.map((q) => q.id)).size).toBe(29);
    expect(exam.questions.reduce((sum, q) => sum + q.points, 0)).toBe(10);
    expect(exam.questions.filter((q) => q.kind === "true_false")).toHaveLength(8);
    expect(exam.questions.filter((q) => q.kind === "essay")).toHaveLength(5);
  });
  it("gives exactly 7 objective points while leaving essays pending", () => {
    const grades = gradeObjective(exam.questions, answers);
    expect(scoreOf(grades)).toBe(7);
    expect(isComplete(grades)).toBe(false);
    expect(grades.filter((g) => g.points === null)).toHaveLength(5);
  });
  it("awards each true/false statement independently", () => {
    const grades = gradeObjective(exam.questions, { q13a: answers.q13a });
    expect(scoreOf(grades)).toBe(0.25);
  });
  it("gives no credit for blank answers", () => {
    expect(scoreOf(gradeObjective(exam.questions, {}))).toBe(0);
  });
  it("never includes solutions in the public projection", () => {
    for (const question of publicQuestions(exam.questions)) {
      expect(question).not.toHaveProperty("acceptedAnswers");
      expect(question).not.toHaveProperty("explanation");
    }
  });
  it("renders every source math expression without a KaTeX error", () => {
    for (const q of exam.questions) {
      const texts = [
        q.prompt,
        q.context ?? "",
        q.explanation,
        ...(q.options?.map((o) => o.text) ?? []),
      ];
      for (const text of texts)
        for (const [, formula] of text.matchAll(/\$([^$]+)\$/g)) {
          expect(() =>
            katex.renderToString(formula, { throwOnError: true, trust: false }),
          ).not.toThrow();
        }
    }
  });
});
