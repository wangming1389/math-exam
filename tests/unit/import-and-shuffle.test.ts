import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { zipSync, strToU8 } from "fflate";
import { examImportSchema } from "@/modules/exams/domain/import-schema";
import { exampleExam } from "@/modules/exams/application/import-template";
import { prepareQuestions } from "@/modules/exams/domain/shuffle";
import { questionGroups } from "@/modules/exams/domain/question-groups";
import { gradeObjective, scoreOf, matchesAnswer } from "@/modules/attempts/domain/grading";
import {
  readDocx,
  UNREADABLE_FORMULA,
  UNREADABLE_IMAGE,
} from "@/modules/exams/infrastructure/docx-reader";
import { parseWordExam } from "@/modules/exams/infrastructure/word-exam-parser";
import { fixtureExams } from "../fixtures/exams";
import type { Exam } from "@/modules/exams/domain/exam";

describe("import validation", () => {
  it("accepts the downloadable example and the standard fixture structure", () => {
    expect(examImportSchema.safeParse(exampleExam).success).toBe(true);
    expect(examImportSchema.safeParse(fixtureExams[0]).success).toBe(true);
  });
  it("requires valid per-section points and unique stable IDs", () => {
    const draft = structuredClone(exampleExam);
    draft.questions[0].points = 1;
    expect(examImportSchema.safeParse(draft).success).toBe(false);
    draft.questions[0].points = 3;
    draft.questions[1].id = draft.questions[0].id;
    expect(examImportSchema.safeParse(draft).success).toBe(false);
  });
  it("rejects mismatched question kinds, missing keys and invalid math", () => {
    for (const patch of [
      { kind: "essay" },
      { acceptedAnswers: [] },
      { acceptedAnswers: ["Z"] },
      { prompt: "$\\unknownCommand{x}$" },
      { prompt: "Missing $delimiter" },
    ]) {
      const draft = structuredClone(exampleExam);
      Object.assign(draft.questions[0], patch);
      expect(examImportSchema.safeParse(draft).success).toBe(false);
    }
  });
  it("requires exactly four related true/false statements", () => {
    const draft = structuredClone(exampleExam);
    draft.questions[1].groupId = "separate";
    expect(examImportSchema.safeParse(draft).success).toBe(false);
  });
  it("blocks unreadable source material until a teacher repairs it", () => {
    for (const marker of [UNREADABLE_FORMULA, UNREADABLE_IMAGE]) {
      const draft = structuredClone(exampleExam);
      draft.questions[0].prompt += marker;
      expect(examImportSchema.safeParse(draft).success).toBe(false);
    }
  });
});

describe("shuffle invariants", () => {
  const exam = fixtureExams[0];
  const settings = { shuffleQuestions: true, shuffleOptions: true };
  it("preserves sections, stable IDs, related subparts and source data", () => {
    const original = structuredClone(exam.questions);
    const prepared = prepareQuestions(exam.questions, settings, () => 0);
    expect(exam.questions).toEqual(original);
    expect(prepared.map((q) => q.section)).toEqual([...prepared.map((q) => q.section)].sort());
    expect(prepared.map((q) => q.id).sort()).toEqual(original.map((q) => q.id).sort());
    expect(prepared.map((q) => q.id)).not.toEqual(original.map((q) => q.id));
    for (const group of questionGroups(original).filter((g) => g.questions.length > 1)) {
      const start = prepared.findIndex((q) => q.id === group.questions[0].id);
      expect(prepared.slice(start, start + group.questions.length).map((q) => q.id)).toEqual(
        group.questions.map((q) => q.id),
      );
    }
  });
  it("remaps the answer key to the new displayed letters, still grading exactly 7 points", () => {
    const prepared = prepareQuestions(exam.questions, settings, () => 0);
    for (const question of prepared.filter((q) => q.kind === "choice")) {
      const original = exam.questions.find((q) => q.id === question.id)!;
      expect(question.options!.find((o) => o.id === question.acceptedAnswers[0])!.text).toBe(
        original.options!.find((o) => o.id === original.acceptedAnswers[0])!.text,
      );
      expect(question.options!.map((o) => o.id)).toEqual(["A", "B", "C", "D"]);
    }
    const answers = Object.fromEntries(
      prepared.filter((q) => q.kind !== "essay").map((q) => [q.id, q.acceptedAnswers[0]]),
    );
    expect(scoreOf(gradeObjective(prepared, answers))).toBe(7);
  });
  it("keeps original order when disabled and never reorders true/false statements", () => {
    expect(
      prepareQuestions(exam.questions, { shuffleQuestions: false, shuffleOptions: false }, () => 0),
    ).toEqual(exam.questions);
    const prepared = prepareQuestions(exam.questions, settings, () => 0);
    for (const q of prepared.filter((q) => q.kind === "true_false"))
      expect(q).toEqual(exam.questions.find((source) => source.id === q.id));
  });
});

describe("DOCX reader", () => {
  it("preserves native fractions and roots", () => {
    const xml =
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body><w:p><m:oMath><m:f><m:num><m:r><m:t>1</m:t></m:r></m:num><m:den><m:rad><m:e><m:r><m:t>x</m:t></m:r></m:e></m:rad></m:den></m:f></m:oMath></w:p></w:body></w:document>';
    expect(readDocx(zipSync({ "word/document.xml": strToU8(xml) }))).toEqual([
      { kind: "paragraph", text: "$\\dfrac{1}{\\sqrt{x}}$" },
    ]);
  });
  it("rejects invalid archives and XML declarations", () => {
    expect(() => readDocx(strToU8("not a zip"))).toThrow();
    expect(() => readDocx(zipSync({ "word/document.xml": strToU8("<!DOCTYPE x><x/>") }))).toThrow();
  });
});

const sourceDirectory = process.env.EXAM_SOURCE_DIR ?? "D:/QUANG/data";
const originalExams: Exam[] = existsSync("private/exams.json")
  ? JSON.parse(readFileSync("private/exams.json", "utf8"))
  : [];
const sourceFiles = existsSync(sourceDirectory)
  ? readdirSync(sourceDirectory).filter((name) => name.endsWith(".docx"))
  : [];
describe.each(sourceFiles)("Word source: %s", (filename) => {
  it("extracts all 29 items and matches every provided objective answer", () => {
    const preview = parseWordExam(readFileSync(`${sourceDirectory}/${filename}`), filename);
    expect(preview.draft.questions).toHaveLength(29);
    const original = originalExams.find((exam) => exam.sourceFile === filename);
    if (original)
      for (const question of preview.draft.questions.filter((q) => q.kind !== "essay")) {
        expect(
          matchesAnswer(
            question.acceptedAnswers[0],
            original.questions.find((q) => q.id === question.id)!.acceptedAnswers,
          ),
        ).toBe(true);
      }
    const validation = examImportSchema.safeParse(preview.draft);
    if (preview.warnings.length === 0) expect(validation.success).toBe(true);
    else {
      expect(validation.success).toBe(false);
      if (!validation.success)
        expect(validation.error.issues.every((issue) => issue.message.includes("đánh dấu"))).toBe(
          true,
        );
    }
  });
});
