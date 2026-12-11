"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { StudentAttempt } from "../domain/attempt";
import type { Answers } from "../domain/grading";
import { api, ApiError, errorMessage } from "@/shared/lib/api";

type SaveState = "saved" | "pending" | "saving" | "error";

/** Owns browser draft recovery, serialized saves and the server-authoritative deadline. */
export function useExamSession(id: string) {
  const [attempt, setAttempt] = useState<StudentAttempt | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const answersRef = useRef<Answers>({});
  const revisionRef = useRef(0);
  const savedRef = useRef("{}");
  const operationRef = useRef<Promise<void> | null>(null);
  const submitLock = useRef(false);
  const clockRef = useRef({ server: 0, performance: 0, deadline: 0 });
  const resultRef = useRef(false);

  const finish = useCallback(
    (result: StudentAttempt) => {
      if (!result.submittedAt) return;
      resultRef.current = true;
      setAttempt(result);
      setShowConfirm(false);
      setError("");
      try {
        sessionStorage.removeItem(`math-draft-${id}`);
        if (JSON.parse(localStorage.getItem("math-active-attempt") ?? "null")?.id === id)
          localStorage.removeItem("math-active-attempt");
      } catch {
        /* Optional storage. */
      }
    },
    [id],
  );

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api<StudentAttempt>(`/api/attempts/${id}`);
      revisionRef.current = data.revision;
      savedRef.current = JSON.stringify(data.answers);
      let initial = data.answers;
      if (!data.submittedAt) {
        try {
          const draft = JSON.parse(sessionStorage.getItem(`math-draft-${id}`) ?? "null");
          if (
            draft?.revision === data.revision &&
            draft.answers &&
            typeof draft.answers === "object"
          ) {
            initial = draft.answers;
            if (JSON.stringify(initial) !== savedRef.current) setSaveState("pending");
          }
        } catch {
          /* Optional storage. */
        }
      }
      answersRef.current = initial;
      setAnswers(initial);
      setAttempt(data);
      clockRef.current = {
        server: Date.parse(data.serverNow),
        performance: performance.now(),
        deadline: Date.parse(data.deadlineAt),
      };
      setSecondsLeft(
        Math.max(0, Math.ceil((Date.parse(data.deadlineAt) - Date.parse(data.serverNow)) / 1000)),
      );
      finish(data);
    } catch (error) {
      setError(errorMessage(error));
    }
  }, [id, finish]);
  useEffect(() => {
    // Hydrate the server attempt and a recoverable browser draft from external storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function persistDraft() {
    try {
      sessionStorage.setItem(
        `math-draft-${id}`,
        JSON.stringify({ revision: revisionRef.current, answers: answersRef.current }),
      );
    } catch {
      /* Server autosave remains available. */
    }
  }

  const save = useCallback(
    async (submit = false) => {
      if (resultRef.current || conflict) return;
      if (submit) {
        if (submitLock.current) return;
        submitLock.current = true;
        setSubmitting(true);
      } else if (submitLock.current) return;
      if (operationRef.current) {
        if (!submit) return;
        await operationRef.current;
      }
      if (resultRef.current) {
        submitLock.current = false;
        setSubmitting(false);
        return;
      }
      const payload = JSON.stringify(answersRef.current);
      if (!submit && payload === savedRef.current) return;
      const operation = (async () => {
        setSaveState("saving");
        setError("");
        try {
          const data = await api<StudentAttempt>(`/api/attempts/${id}${submit ? "/submit" : ""}`, {
            method: submit ? "POST" : "PUT",
            body: JSON.stringify({ answers: answersRef.current, revision: revisionRef.current }),
          });
          revisionRef.current = data.revision;
          savedRef.current = payload;
          finish(data);
          if (!data.submittedAt) {
            const pending = JSON.stringify(answersRef.current) !== payload;
            setSaveState(pending ? "pending" : "saved");
            try {
              if (pending)
                sessionStorage.setItem(
                  `math-draft-${id}`,
                  JSON.stringify({ revision: data.revision, answers: answersRef.current }),
                );
              else sessionStorage.removeItem(`math-draft-${id}`);
            } catch {
              /* Optional. */
            }
          }
        } catch (error) {
          setSaveState("error");
          setError(errorMessage(error));
          if (error instanceof ApiError && error.status === 409) setConflict(true);
        } finally {
          if (submit) {
            setSubmitting(false);
            submitLock.current = false;
          }
        }
      })();
      operationRef.current = operation;
      await operation;
      operationRef.current = null;
    },
    [id, finish, conflict],
  );

  useEffect(() => {
    if (!attempt || attempt.submittedAt) return;
    const timer = setTimeout(() => {
      void save();
    }, 700);
    return () => clearTimeout(timer);
  }, [answers, attempt, save]);
  useEffect(() => {
    if (!attempt || attempt.submittedAt) return;
    const interval = setInterval(() => {
      void save();
    }, 5000);
    const online = () => {
      void save();
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(answersRef.current) !== savedRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      clearInterval(interval);
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [attempt, save]);
  useEffect(() => {
    if (!attempt || attempt.submittedAt) return;
    const timer = setInterval(() => {
      const clock = clockRef.current;
      setSecondsLeft(
        Math.max(
          0,
          Math.ceil(
            (clock.deadline - clock.server - (performance.now() - clock.performance)) / 1000,
          ),
        ),
      );
    }, 500);
    return () => clearInterval(timer);
  }, [attempt]);
  useEffect(() => {
    if (secondsLeft !== 0 || !attempt || attempt.submittedAt || conflict) return;
    const timer = setInterval(() => {
      void save(true);
    }, 5000);
    void save(true);
    return () => clearInterval(timer);
  }, [secondsLeft, attempt, save, conflict]);

  function changeAnswer(questionId: string, value: string) {
    answersRef.current = { ...answersRef.current, [questionId]: value };
    setAnswers(answersRef.current);
    setSaveState("pending");
    persistDraft();
  }
  return {
    attempt,
    answers,
    error,
    saveState,
    secondsLeft,
    showConfirm,
    setShowConfirm,
    submitting,
    conflict,
    load,
    save,
    changeAnswer,
  };
}
