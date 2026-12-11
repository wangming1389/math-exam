import type { Exam, Question } from "../../src/modules/exams/domain/exam";

// Synthetic fixtures only. Real questions and answer keys stay in PostgreSQL/private imports.
const questions: Question[] = [
  ...Array.from({ length: 12 }, (_, i): Question => ({
    id: `q${i + 1}`,
    label: `Câu ${i + 1}`,
    kind: "choice",
    section: 1,
    prompt: `Câu hỏi thử nghiệm ${i + 1}: chọn đáp án cho biểu thức $x^2$.`,
    options: "ABCD".split("").map((id) => ({ id, text: `Phương án ${id}` })),
    points: 0.25,
    acceptedAnswers: [i === 1 ? "A" : "C"],
    explanation: "Hướng dẫn giải dùng để kiểm thử.",
  })),
  ...[13, 14].flatMap((n) =>
    "abcd".split("").map((letter, i): Question => ({
      id: `q${n}${letter}`,
      label: `Câu ${n}${letter}`,
      kind: "true_false",
      section: 2,
      context: "Giả thiết của câu đúng/sai thử nghiệm.",
      prompt: `Nhận định ${letter}: $x\\ge0$.`,
      points: 0.25,
      acceptedAnswers: [String(i !== 2)],
      explanation: "Nhận xét độc lập từng ý.",
    })),
  ),
  ...["10", "5", "60", "50.2"].map((answer, i): Question => ({
    id: `q${15 + i}`,
    label: `Câu ${15 + i}`,
    kind: "short",
    section: 3,
    prompt: "Nhập kết quả của câu hỏi thử nghiệm.",
    points: 0.5,
    acceptedAnswers: [answer],
    explanation: `Kết quả: ${answer}.`,
  })),
  ...["1", "2", "3", "4a", "4b"].map((id): Question => ({
    id: `e${id}`,
    label: `Bài ${id}`,
    kind: "essay",
    section: 4,
    prompt: "Trình bày cách giải câu tự luận thử nghiệm.",
    points: id === "3" ? 1 : 0.5,
    acceptedAnswers: [],
    explanation: "Cho điểm theo các bước giải. Chấp nhận cách giải khác đúng.",
  })),
];
export const fixtureExams: Exam[] = [1, 2].map((number) => ({
  id: `fixture-${number}`,
  title: `Đề kiểm thử ${number}`,
  subtitle: "Dữ liệu giả lập",
  durationMinutes: 90,
  questionCount: 22,
  published: true,
  shuffleQuestions: false,
  shuffleOptions: false,
  questions,
  sourceFile: "synthetic",
}));
