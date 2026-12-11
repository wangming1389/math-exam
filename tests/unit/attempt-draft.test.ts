import { describe, expect, it } from "vitest";
import { recoverDraftAnswers } from "@/modules/attempts/presentation/attempt-draft";
import { fixtureExams } from "../fixtures/exams";

const snapshot = { revision: 3, questions: fixtureExams[0].questions };

describe("recovering an untrusted browser draft", () => {
  it("restores a valid draft only at the current server revision", () => {
    const answers = { q1: "C", q13a: "false", e1: "A solution" };
    expect(recoverDraftAnswers(JSON.stringify({ revision: 3, answers }), snapshot)).toEqual(
      answers,
    );
    expect(recoverDraftAnswers(JSON.stringify({ revision: 2, answers }), snapshot)).toBeNull();
  });

  it.each([
    null,
    "broken JSON",
    "null",
    JSON.stringify({ revision: 3, answers: ["C"] }),
    JSON.stringify({ revision: 3, answers: { q1: { text: "C" } } }),
    JSON.stringify({ revision: 3, answers: { missing: "A" } }),
    JSON.stringify({ revision: 3, answers: { q1: "Z" } }),
    JSON.stringify({ revision: 3, answers: { q13a: "maybe" } }),
    JSON.stringify({ revision: 3, answers: { q15: "x".repeat(101) } }),
    JSON.stringify({ revision: 3, answers: { e1: "x".repeat(12001) } }),
  ])("falls back to server answers for an invalid draft", (serialized) => {
    expect(recoverDraftAnswers(serialized, snapshot)).toBeNull();
  });
});
