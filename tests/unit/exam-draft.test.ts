import { describe, expect, it } from "vitest";
import { updateDraftQuestion } from "@/modules/exams/domain/exam-draft";
import { fixtureExams } from "../fixtures/exams";

describe("editing an exam draft", () => {
  it("updates the common context of one group without changing its statements or the source", () => {
    const questions = structuredClone(fixtureExams[0].questions);
    const original = structuredClone(questions);
    const updated = updateDraftQuestion(questions, "q13a", {
      context: "New common context",
      prompt: "New statement a",
    });
    expect(questions).toEqual(original);
    expect(
      updated.filter((question) => /^q13/.test(question.id)).map((question) => question.context),
    ).toEqual(Array(4).fill("New common context"));
    expect(updated.find((question) => question.id === "q13a")?.prompt).toBe("New statement a");
    expect(updated.find((question) => question.id === "q13b")?.prompt).toBe(
      original.find((question) => question.id === "q13b")?.prompt,
    );
    expect(updated.find((question) => question.id === "q14a")?.context).toBe(
      original.find((question) => question.id === "q14a")?.context,
    );
  });

  it("edits only the requested item when common context is unchanged", () => {
    const questions = fixtureExams[0].questions;
    const updated = updateDraftQuestion(questions, "q13a", { points: 0.5 });
    expect(updated.find((question) => question.id === "q13a")?.points).toBe(0.5);
    expect(updated.filter((question) => question.id !== "q13a")).toEqual(
      questions.filter((question) => question.id !== "q13a"),
    );
    expect(updateDraftQuestion(questions, "missing", { context: "Ignored" })).toBe(questions);
  });
});
