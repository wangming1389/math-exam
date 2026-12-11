import { z } from "zod";
import katex from "katex";
import { questionGroups } from "./question-groups";
import { durationMinutesSchema } from "./exam-configuration";

export const MAX_IMPORT_BYTES = 3 * 1024 * 1024;

const text = (max: number) => z.string().trim().min(1, "Nội dung không được để trống.").max(max);
const questionSchema = z
  .object({
    id: text(30).regex(/^[a-zA-Z0-9_-]+$/, "ID câu chỉ gồm chữ, số, dấu gạch ngang/gạch dưới."),
    label: text(60),
    section: z.number().int().min(1).max(4),
    kind: z.enum(["choice", "true_false", "short", "essay"]),
    prompt: text(12000),
    context: z.string().max(12000).optional(),
    groupId: text(60).optional(),
    groupLabel: text(60).optional(),
    options: z
      .array(
        z.object({
          id: z.string().regex(/^[ABCD]$/, "Mã phương án phải là A/B/C/D."),
          text: text(4000),
        }),
      )
      .optional(),
    points: z
      .number()
      .positive()
      .max(3)
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7,
        "Điểm tối đa 2 chữ số thập phân.",
      ),
    acceptedAnswers: z.array(text(100)).max(10),
    explanation: z.string().max(20000).default(""),
  })
  .superRefine((q, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message: `${q.label}: ${message}` });
    if (
      [q.prompt, q.context ?? "", q.explanation, ...(q.options?.map((o) => o.text) ?? [])].some(
        (value) => /\[(?:CÔNG THỨC CẦN BỔ SUNG|HÌNH MINH HỌA CẦN KIỂM TRA)\]/.test(value),
      )
    )
      issue("còn phần đánh dấu từ Word; hãy bổ sung nội dung rồi xóa dấu đánh dấu.");
    const kinds = ["choice", "true_false", "short", "essay"];
    if (q.kind !== kinds[q.section - 1]) issue("dạng câu hỏi không khớp phần của đề.");
    if (q.kind === "choice") {
      if (q.options?.length !== 4 || new Set(q.options.map((o) => o.id)).size !== 4)
        issue("cần đủ bốn phương án A, B, C, D.");
      if (q.acceptedAnswers.length !== 1 || !q.options?.some((o) => o.id === q.acceptedAnswers[0]))
        issue("cần một đáp án đúng thuộc A/B/C/D.");
    } else {
      if (q.options?.length) issue("chỉ câu trắc nghiệm A/B/C/D mới có options.");
      if (
        q.kind === "true_false" &&
        (q.acceptedAnswers.length !== 1 || !["true", "false"].includes(q.acceptedAnswers[0]))
      )
        issue("đáp án đúng/sai phải là true hoặc false.");
      if (q.kind === "short" && !q.acceptedAnswers.length) issue("chưa có đáp án trả lời ngắn.");
      if (q.kind === "essay" && q.acceptedAnswers.length)
        issue("tự luận được giáo viên chấm, không có acceptedAnswers.");
    }
    for (const content of [
      q.prompt,
      q.context ?? "",
      q.explanation,
      ...(q.options?.map((o) => o.text) ?? []),
    ]) {
      if ((content.match(/\$/g)?.length ?? 0) % 2) {
        issue("công thức cần đủ cặp dấu $.");
        break;
      }
      for (const [, formula] of content.matchAll(/\$([^$]+)\$/g)) {
        try {
          katex.renderToString(formula, { throwOnError: true, trust: false, strict: "ignore" });
        } catch {
          issue(`công thức không hợp lệ: ${formula.slice(0, 70)}`);
        }
      }
    }
  });

export const examImportSchema = z
  .object({
    title: text(150),
    subtitle: z.string().trim().max(250).default("Toán 9, Học kì I"),
    durationMinutes: durationMinutesSchema.default(90),
    shuffleQuestions: z.boolean().default(false),
    shuffleOptions: z.boolean().default(false),
    questions: z.array(questionSchema).min(4).max(100),
  })
  .superRefine((exam, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    if (new Set(exam.questions.map((q) => q.id)).size !== exam.questions.length)
      issue("ID câu hỏi bị trùng.");
    for (const [index, total] of [3, 2, 2, 3].entries()) {
      const sum = exam.questions
        .filter((q) => q.section === index + 1)
        .reduce((s, q) => s + q.points, 0);
      if (Math.abs(sum - total) > 1e-7)
        issue(
          `Phần ${index + 1} phải có tổng ${total} điểm (hiện ${Math.round(sum * 100) / 100}).`,
        );
    }
    for (const group of questionGroups(exam.questions)) {
      const first = group.questions[0];
      if (group.questions.some((q) => q.kind !== first.kind || q.context !== first.context))
        issue(`${group.label}: các ý cùng nhóm phải có cùng dạng và giả thiết.`);
      if (first.kind === "true_false" && group.questions.length !== 4)
        issue(`${group.label}: cần đủ 4 ý đúng/sai a–d; dùng groupId để ghép các ý.`);
    }
  });

export type ExamImport = z.infer<typeof examImportSchema>;
export interface ImportPreview {
  draft: ExamImport;
  warnings: string[];
  sourceFile: string;
}
