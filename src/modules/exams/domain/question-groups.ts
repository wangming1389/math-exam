import type { PublicQuestion } from "./exam";

export interface QuestionGroup<T extends PublicQuestion = PublicQuestion> {
  id: string;
  label: string;
  questions: T[];
}

/** Related statements/subparts are one shuffle unit; their stable IDs remain answer keys. */
export function questionGroups<T extends PublicQuestion>(questions: T[]): QuestionGroup<T>[] {
  const groups = new Map<string, QuestionGroup<T>>();
  for (const question of questions) {
    const related = question.kind === "true_false" || question.kind === "essay";
    const inferredId = related ? question.id.replace(/([0-9])[a-d]$/, "$1") : question.id;
    const id = `${question.section}:${question.groupId ?? inferredId}`;
    const existing = groups.get(id);
    if (existing) existing.questions.push(question);
    else
      groups.set(id, {
        id,
        label:
          question.groupLabel ??
          (related ? question.label.replace(/([0-9])[a-d]$/, "$1") : question.label),
        questions: [question],
      });
  }
  return [...groups.values()];
}
