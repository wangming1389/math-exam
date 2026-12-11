export type QuestionKind = "choice" | "true_false" | "short" | "essay";

export interface Question {
  id: string;
  label: string;
  section: number;
  kind: QuestionKind;
  prompt: string;
  context?: string;
  groupId?: string;
  groupLabel?: string;
  options?: { id: string; text: string }[];
  points: number;
  acceptedAnswers: string[];
  explanation: string;
}

export type PublicQuestion = Omit<Question, "acceptedAnswers" | "explanation">;
export interface ExamSummary {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  questionCount: number;
  published: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}
export interface Exam extends ExamSummary {
  questions: Question[];
  sourceFile: string;
}

export type ExamConfiguration = Pick<
  ExamSummary,
  "durationMinutes" | "published" | "shuffleQuestions" | "shuffleOptions"
>;

export function publicQuestions(questions: Question[]): PublicQuestion[] {
  return questions.map(
    ({ id, label, section, kind, prompt, context, groupId, groupLabel, options, points }) => ({
      id,
      label,
      section,
      kind,
      prompt,
      context,
      groupId,
      groupLabel,
      options,
      points,
    }),
  );
}

export const SECTIONS = [
  { title: "Trắc nghiệm", description: "Chọn một đáp án đúng cho mỗi câu.", points: 3 },
  {
    title: "Đúng hay sai?",
    description: "Đánh giá từng nhận định. Mỗi ý đúng được 0,25 điểm.",
    points: 2,
  },
  {
    title: "Trả lời ngắn",
    description: "Nhập kết quả. Có thể dùng dấu phẩy hoặc dấu chấm thập phân.",
    points: 2,
  },
  {
    title: "Tự luận",
    description: "Trình bày cách giải bằng văn bản. Giáo viên sẽ chấm phần này.",
    points: 3,
  },
] as const;
