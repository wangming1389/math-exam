import type { Question } from "./exam";
import { questionGroups } from "./question-groups";

/** A common context belongs to the whole question group, while other edits affect one item. */
export function updateDraftQuestion(
  questions: Question[],
  id: string,
  patch: Partial<Question>,
): Question[] {
  const group = questionGroups(questions).find((group) =>
    group.questions.some((question) => question.id === id),
  );
  if (!group) return questions;
  const groupIds = new Set(group.questions.map((question) => question.id));
  return questions.map((question) => {
    if (question.id === id) return { ...question, ...patch };
    if (patch.context !== undefined && groupIds.has(question.id))
      return { ...question, context: patch.context };
    return question;
  });
}
