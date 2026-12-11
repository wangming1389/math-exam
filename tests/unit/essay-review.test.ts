import { describe, expect, it } from "vitest";
import { applyEssayReview } from "@/modules/attempts/domain/essay-review";
import { gradeObjective, scoreOf } from "@/modules/attempts/domain/grading";
import { studentView } from "@/modules/attempts/domain/student-view";
import { fixtureAttempt } from "../fixtures/attempts";

describe("essay grading policy", () => {
  it.each([-0.01, 0.51, 0.123, NaN, Infinity])("rejects an invalid essay score %s", (points) => {
    const attempt = fixtureAttempt();
    expect(() =>
      applyEssayReview(attempt.questions, gradeObjective(attempt.questions, {}), [
        { questionId: "e1", points, feedback: "" },
      ]),
    ).toThrow();
  });
  it("preserves objective scores and leaves other essays pending", () => {
    const attempt = fixtureAttempt();
    const grades = gradeObjective(attempt.questions, { q1: "C" });
    const result = applyEssayReview(attempt.questions, grades, [
      { questionId: "e1", points: 0.25, feedback: "Partial credit" },
    ]);
    expect(result.find((g) => g.questionId === "q1")).toEqual(
      grades.find((g) => g.questionId === "q1"),
    );
    expect(result.find((g) => g.questionId === "e1")).toMatchObject({
      points: 0.25,
      correct: false,
      feedback: "Partial credit",
    });
    expect(result.find((g) => g.questionId === "e2")?.points).toBeNull();
    expect(scoreOf(result)).toBe(0.5);
    expect(grades.find((g) => g.questionId === "e1")?.points).toBeNull();
  });
  it("rejects objective IDs and repeated essay IDs", () => {
    const attempt = fixtureAttempt();
    const grades = gradeObjective(attempt.questions, {});
    const item = { questionId: "e1", points: 0.5, feedback: "" };
    expect(() =>
      applyEssayReview(attempt.questions, grades, [{ ...item, questionId: "q1" }]),
    ).toThrow();
    expect(() => applyEssayReview(attempt.questions, grades, [item, item])).toThrow();
  });
  it("can clear an essay score back to pending", () => {
    const attempt = fixtureAttempt();
    const grades = applyEssayReview(attempt.questions, gradeObjective(attempt.questions, {}), [
      { questionId: "e1", points: 0.5, feedback: "" },
    ]);
    const result = applyEssayReview(attempt.questions, grades, [
      { questionId: "e1", points: null, feedback: "Recheck" },
    ]);
    expect(result.find((g) => g.questionId === "e1")).toMatchObject({
      points: null,
      correct: null,
      feedback: "Recheck",
    });
  });
});

describe("student projection", () => {
  it("ignores grades that are not objective questions in the attempt snapshot", () => {
    const attempt = fixtureAttempt();
    const grades = [
      ...gradeObjective(attempt.questions, { q1: "C" }),
      { questionId: "unknown", points: 5, correct: true, feedback: "" },
    ];
    expect(studentView({ ...attempt, grades }).score).toBe(0.25);
  });
  it("publishes only the objective subtotal while essays are partially reviewed", () => {
    const attempt = fixtureAttempt();
    const grades = applyEssayReview(
      attempt.questions,
      gradeObjective(attempt.questions, { q1: "C" }),
      [{ questionId: "e1", points: 0.5, feedback: "Private feedback" }],
    );
    const view = studentView({
      ...attempt,
      grades,
      score: scoreOf(grades),
      submittedAt: attempt.serverNow,
    });
    expect(view.score).toBe(0.25);
    expect(view.questions).toEqual([]);
    expect(JSON.stringify(view)).not.toMatch(
      /acceptedAnswers|explanation|ownerHash|Private feedback/,
    );
  });
});
