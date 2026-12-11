import type { Question } from "./exam";
import { questionGroups } from "./question-groups";

function shuffled<T>(items: T[], nextIndex: (max: number) => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = nextIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function prepareQuestions(
  questions: Question[],
  settings: { shuffleQuestions: boolean; shuffleOptions: boolean },
  nextIndex: (max: number) => number,
): Question[] {
  const snapshot = structuredClone(questions);
  const sections = [...new Set(snapshot.map((question) => question.section))].sort();
  return sections.flatMap((section) => {
    const groups = questionGroups(snapshot.filter((question) => question.section === section));
    const ordered = settings.shuffleQuestions ? shuffled(groups, nextIndex) : groups;
    return ordered.flatMap((group) =>
      group.questions.map((question) => {
        if (!settings.shuffleOptions || question.kind !== "choice" || !question.options)
          return question;
        const options = shuffled(question.options, nextIndex);
        const correctIds = new Set(question.acceptedAnswers);
        return {
          ...question,
          options: options.map((option, index) => ({ id: "ABCD"[index], text: option.text })),
          acceptedAnswers: options.flatMap((option, index) =>
            correctIds.has(option.id) ? ["ABCD"[index]] : [],
          ),
        };
      }),
    );
  });
}
