import type { StudentAttempt } from "../domain/attempt";
import type { Answers } from "../domain/grading";
import { answerSnapshotSchema, validateAnswers } from "../domain/answer-validation";

/** Browser storage is untrusted; only restore a draft for this exact server revision and question set. */
export function recoverDraftAnswers(
  serialized: string | null,
  snapshot: Pick<StudentAttempt, "revision" | "questions">,
): Answers | null {
  if (!serialized) return null;
  try {
    const input: unknown = JSON.parse(serialized);
    const result = answerSnapshotSchema.safeParse(input);
    if (!result.success || result.data.revision !== snapshot.revision) return null;
    validateAnswers(snapshot.questions, result.data.answers);
    return result.data.answers;
  } catch {
    return null;
  }
}
