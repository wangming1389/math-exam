import type { Question } from "../domain/exam";
import type { ImportPreview } from "../domain/import-schema";
import { readDocx, UNREADABLE_FORMULA, UNREADABLE_IMAGE, type DocumentBlock } from "./docx-reader";

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 };
const sectionOf = (text: string) =>
  ROMAN[text.match(/^(?:PHẦN\s+)?(IV|III|II|I)\./i)?.[1].toUpperCase() ?? ""];
const numberOf = (text: string) => text.match(/(?:Câu\s*)?(\d+)/i)?.[1];
const booleanAnswer = (text: string) =>
  /^đúng$/i.test(text.trim()) ? "true" : /^sai$/i.test(text.trim()) ? "false" : "";
const pointsOf = (text: string, fallback: number) =>
  Number(text.match(/\(([\d,.]+)\s*(?:điểm|đ)/i)?.[1].replace(",", ".") ?? fallback);

function parseOptions(text: string): { id: string; text: string }[] {
  const masked = text.replace(/\$[^$]*\$/g, (formula) => " ".repeat(formula.length));
  const matches = [...masked.matchAll(/([A-D])\./g)];
  return matches.map((match, index) => ({
    id: match[1],
    text: text
      .slice(match.index! + match[0].length, matches[index + 1]?.index ?? text.length)
      .trim(),
  }));
}

/** Supports the supplied Word layouts: choices in tables or paragraphs, keys in rows or columns. */
export function parseWordExam(bytes: Uint8Array, filename: string): ImportPreview {
  const blocks = readDocx(bytes);
  const questions: Question[] = [];
  const warnings = new Set<string>();
  let section = 0;
  let answersStarted = false;
  let current: Question | undefined;
  let tfContext = "";
  let tfNumber = "";
  let essayBase: Question | undefined;
  const essayParts = new Map<string, Question[]>();
  const explanations = new Map<string, string>();
  let lastGuide = "";

  const find = (id: string) => questions.find((question) => question.id === id);
  function answerTable(rows: string[][]) {
    const header = rows[0] ?? [];
    if (/đáp án/i.test(rows[1]?.[0] ?? "")) {
      for (let i = 1; i < header.length; i++) {
        const q = find(`q${numberOf(header[i])}`);
        if (q) q.acceptedAnswers = [rows[1][i]?.trim() ?? ""];
      }
      return;
    }
    if (section === 2 && header.some((cell) => /ý\s*a\)/i.test(cell))) {
      for (const row of rows.slice(1))
        for (let i = 1; i <= 4; i++) {
          const q = find(`q${numberOf(row[0])}${"abcd"[i - 1]}`);
          if (q) q.acceptedAnswers = [booleanAnswer(row[i] ?? "")];
        }
      return;
    }
    for (const row of rows.slice(1)) {
      if (section === 4) {
        const key = row[0]?.match(/^Bài\s*(\d+)([a-d])?/i);
        if (key && row[1]) lastGuide = `e${key[1]}${key[2] ?? ""}`;
        if (lastGuide && row[1])
          explanations.set(
            lastGuide,
            [explanations.get(lastGuide), row[1]].filter(Boolean).join("\n"),
          );
        continue;
      }
      const n = row[0]?.trim();
      if (!/^\d+$/.test(n)) continue;
      if (section === 2) {
        const part = row[1]?.match(/([a-d])\)/i)?.[1];
        const q = find(`q${n}${part}`);
        if (q) {
          q.acceptedAnswers = [booleanAnswer(row[2] ?? "")];
          q.explanation = row[3] ?? "";
        }
      } else {
        const q = find(`q${n}`);
        if (q) {
          q.acceptedAnswers = [row[1]?.trim() ?? ""];
          q.explanation = row[2] ?? "";
        }
      }
    }
  }
  function addOptions(text: string) {
    if (!current || current.kind !== "choice") return;
    current.options = [...(current.options ?? []), ...parseOptions(text)];
  }
  function paragraph(text: string) {
    if (/ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM|HƯỚNG DẪN CHẤM VÀ THANG ĐIỂM/i.test(text)) {
      answersStarted = true;
      section = 0;
      return;
    }
    const foundSection = sectionOf(text);
    if (foundSection) {
      section = foundSection;
      current = undefined;
      essayBase = undefined;
      return;
    }
    if (answersStarted || !section || !text) return;
    const start = text.match(/^Câu\s*(\d+)\.\s*(.*)$/is);
    if (start && section <= 3) {
      const n = start[1];
      if (section === 2) {
        tfNumber = n;
        tfContext = start[2];
        current = undefined;
        return;
      }
      current = {
        id: `q${n}`,
        label: `Câu ${n}`,
        section,
        kind: section === 1 ? "choice" : "short",
        prompt: start[2],
        points: section === 1 ? 0.25 : 0.5,
        acceptedAnswers: [],
        explanation: "",
      };
      if (section === 1) current.options = [];
      questions.push(current);
      return;
    }
    const part = text.match(/^([a-d])\)\s*(.*)$/is);
    if (section === 2 && part && tfNumber) {
      current = {
        id: `q${tfNumber}${part[1]}`,
        label: `Câu ${tfNumber}${part[1]}`,
        groupId: `q${tfNumber}`,
        groupLabel: `Câu ${tfNumber}`,
        section: 2,
        kind: "true_false",
        context: tfContext,
        prompt: part[2],
        points: 0.25,
        acceptedAnswers: [],
        explanation: "",
      };
      questions.push(current);
      return;
    }
    const essay = text.match(/^Bài\s*(\d+)\.?\s*(\([\d,.]+\s*điểm\))\.?\s*(.*)$/is);
    if (section === 4 && essay) {
      essayBase = {
        id: `e${essay[1]}`,
        label: `Bài ${essay[1]}`,
        section: 4,
        kind: "essay",
        prompt: essay[3],
        points: pointsOf(essay[2], 0.5),
        acceptedAnswers: [],
        explanation: "",
      };
      current = essayBase;
      questions.push(current);
      return;
    }
    if (section === 4 && part && essayBase) {
      const parts = essayParts.get(essayBase.id) ?? [];
      if (!parts.length) questions.splice(questions.indexOf(essayBase), 1);
      current = {
        ...essayBase,
        id: `${essayBase.id}${part[1]}`,
        label: `${essayBase.label}${part[1]}`,
        groupId: essayBase.id,
        groupLabel: essayBase.label,
        context: essayBase.prompt,
        prompt: part[2],
      };
      parts.push(current);
      essayParts.set(essayBase.id, parts);
      questions.push(current);
      return;
    }
    if (section === 1 && /^[A-D]\./.test(text)) {
      addOptions(text);
      return;
    }
    if (current && !/^Thí sinh|HẾT|[-—]+\s*HẾT/i.test(text)) current.prompt += `\n${text}`;
  }
  for (const block of blocks) {
    if (block.kind === "paragraph") paragraph(block.text);
    else if (answersStarted) answerTable(block.rows);
    else if (section === 1) for (const row of block.rows) for (const cell of row) addOptions(cell);
  }
  for (const [id, parts] of essayParts) {
    const total = parts[0].points;
    for (const part of parts) {
      part.points = total / parts.length;
      part.explanation = explanations.get(part.id) ?? explanations.get(id) ?? "";
    }
  }
  for (const q of questions) {
    q.explanation ||= explanations.get(q.id) ?? "";
    if (q.kind !== "essay" && !q.acceptedAnswers[0])
      warnings.add(`${q.label}: chưa đọc được đáp án; cần bổ sung trước khi tạo đề.`);
    const content = [
      q.prompt,
      q.context ?? "",
      q.explanation,
      ...(q.options?.map((o) => o.text) ?? []),
    ].join(" ");
    if (content.includes(UNREADABLE_FORMULA))
      warnings.add(`${q.label}: có công thức MathType cũ, cần nhập lại phần được đánh dấu.`);
    if (content.includes(UNREADABLE_IMAGE))
      warnings.add(
        `${q.label}: có hình minh họa; cần bổ sung mô tả đủ dữ kiện và xóa dấu đánh dấu sau khi kiểm tra.`,
      );
  }
  if (!questions.length)
    throw new Error(
      "Chưa nhận diện được đề. File cần có PHẦN I–IV, Câu/Bài và bảng đáp án giống mẫu hiện tại.",
    );
  // Unrecognized source material must be repaired, never silently discarded.
  return {
    draft: {
      title: filename.replace(/\.docx$/i, ""),
      subtitle: "Toán 9, Học kì I",
      durationMinutes: 90,
      shuffleQuestions: false,
      shuffleOptions: false,
      questions,
    },
    warnings: [...warnings],
    sourceFile: filename,
  };
}

export type { DocumentBlock };
