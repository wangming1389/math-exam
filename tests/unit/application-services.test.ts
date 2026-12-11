import { describe, expect, it, vi } from "vitest";
import { createAttemptService } from "@/modules/attempts/application/attempt-service";
import type { AttemptRepository } from "@/modules/attempts/application/ports";
import { createAuthService } from "@/modules/auth/application/auth-service";
import type { AuthDependencies } from "@/modules/auth/application/ports";
import { createExamService } from "@/modules/exams/application/exam-service";
import type { ExamRepository } from "@/modules/exams/application/ports";
import { fixtureAttempt } from "../fixtures/attempts";
import { fixtureExams } from "../fixtures/exams";
import { gradeObjective } from "@/modules/attempts/domain/grading";

function attemptHarness() {
  const state = { attempt: fixtureAttempt() };
  const repository = {
    findAttempt: vi
      .fn<AttemptRepository["findAttempt"]>()
      .mockImplementation(async () => structuredClone(state.attempt)),
    createAttempt: vi.fn<AttemptRepository["createAttempt"]>().mockResolvedValue(undefined),
    saveAnswers: vi.fn<AttemptRepository["saveAnswers"]>().mockResolvedValue(true),
    submitAttempt: vi.fn<AttemptRepository["submitAttempt"]>().mockResolvedValue(true),
    expiredAttemptIds: vi.fn<AttemptRepository["expiredAttemptIds"]>().mockResolvedValue([]),
    listAttempts: vi.fn<AttemptRepository["listAttempts"]>(),
    saveReview: vi.fn<AttemptRepository["saveReview"]>().mockResolvedValue(true),
  } satisfies AttemptRepository;
  const exam = structuredClone(fixtureExams[0]);
  const service = createAttemptService({
    repository,
    examForAttempt: async () => exam,
    newId: () => state.attempt.id,
    nextIndex: () => 0,
  });
  return { state, repository, service, exam };
}

describe("attempt use cases without Next.js or a database", () => {
  it("validates student input even when called without an HTTP route", async () => {
    const { service, repository, state } = attemptHarness();
    await expect(
      service.startAttempt(
        { examId: "", studentName: "A", studentClass: "" },
        state.attempt.ownerHash,
      ),
    ).rejects.toMatchObject({ name: "ZodError" });
    await expect(
      service.saveStudentAnswers(state.attempt.id, state.attempt.ownerHash, {
        answers: { e1: "x".repeat(12001) },
        revision: 0,
      }),
    ).rejects.toMatchObject({ name: "ZodError" });
    expect(repository.findAttempt).not.toHaveBeenCalled();
    expect(repository.createAttempt).not.toHaveBeenCalled();
    expect(repository.saveAnswers).not.toHaveBeenCalled();
  });

  it("normalizes list filters before calling the repository", async () => {
    const { service, repository } = attemptHarness();
    await service.adminAttempts({ search: "s".repeat(101), page: "-20", status: "unknown" });
    expect(repository.listAttempts).toHaveBeenCalledWith("s".repeat(100), "all", 1);
  });
  it("snapshots the shuffled exam without changing the source and returns only public data", async () => {
    const { service, repository, state, exam } = attemptHarness();
    exam.shuffleQuestions = true;
    exam.shuffleOptions = true;
    const source = structuredClone(exam);
    await service.startAttempt(
      { examId: exam.id, studentName: "Test student", studentClass: "9-TEST" },
      state.attempt.ownerHash,
    );
    const snapshot = repository.createAttempt.mock.calls[0][4];
    expect(snapshot.questions).not.toBe(exam.questions);
    expect(snapshot.questions.map((q) => q.id)).not.toEqual(source.questions.map((q) => q.id));
    expect(exam).toEqual(source);
    const result = await service.loadStudentAttempt(state.attempt.id, state.attempt.ownerHash);
    expect(JSON.stringify(result)).not.toMatch(/acceptedAnswers|explanation|ownerHash/);
  });

  it("rejects another owner before saving or submitting", async () => {
    const { service, repository, state } = attemptHarness();
    await expect(
      service.saveStudentAnswers(state.attempt.id, "another-owner", { answers: {}, revision: 0 }),
    ).rejects.toMatchObject({ code: "not_found" });
    expect(repository.saveAnswers).not.toHaveBeenCalled();
    expect(repository.submitAttempt).not.toHaveBeenCalled();
  });

  it("rejects a stale revision before persisting answers", async () => {
    const { service, repository, state } = attemptHarness();
    state.attempt.revision = 3;
    await expect(
      service.saveStudentAnswers(state.attempt.id, state.attempt.ownerHash, {
        answers: { q1: "C" },
        revision: 2,
      }),
    ).rejects.toMatchObject({ code: "conflict" });
    expect(repository.saveAnswers).not.toHaveBeenCalled();
  });

  it("reports a compare-and-swap conflict rather than returning an unsaved success", async () => {
    const { service, repository, state } = attemptHarness();
    repository.saveAnswers.mockResolvedValue(false);
    await expect(
      service.saveStudentAnswers(state.attempt.id, state.attempt.ownerHash, {
        answers: { q1: "C" },
        revision: 0,
      }),
    ).rejects.toMatchObject({ code: "conflict" });
  });

  it("retries expiry using the latest saved answers when a concurrent save wins", async () => {
    const { service, repository, state } = attemptHarness();
    state.attempt.serverNow = "2026-01-01T02:00:00.000Z";
    repository.submitAttempt.mockImplementation(async (_snapshot, answers, grades, score) => {
      if (repository.submitAttempt.mock.calls.length === 1) {
        state.attempt = { ...state.attempt, answers: { q1: "C" }, revision: 1 };
        return false;
      }
      state.attempt = {
        ...state.attempt,
        answers,
        grades,
        score,
        submittedAt: state.attempt.deadlineAt,
        submissionReason: "timeout",
        revision: 2,
      };
      return true;
    });
    const result = await service.submitStudentAttempt(state.attempt.id, state.attempt.ownerHash, {
      answers: { q1: "A", q2: "A" },
      revision: 0,
    });
    expect(repository.submitAttempt).toHaveBeenCalledTimes(2);
    expect(repository.submitAttempt.mock.calls[1][1]).toEqual({ q1: "C" });
    expect(result.score).toBe(0.25);
    expect(result.submissionReason).toBe("timeout");
    expect(result.questions).toEqual([]);
    expect(result.answers).toEqual({});
  });

  it("keeps repeated submission idempotent", async () => {
    const { service, repository, state } = attemptHarness();
    state.attempt = {
      ...state.attempt,
      submittedAt: state.attempt.serverNow,
      score: 0,
      grades: gradeObjective(state.attempt.questions, {}),
    };
    const result = await service.submitStudentAttempt(state.attempt.id, state.attempt.ownerHash, {
      answers: { q1: "C" },
      revision: 0,
    });
    expect(result.submittedAt).toBe(state.attempt.submittedAt);
    expect(result.score).toBe(0);
    expect(repository.submitAttempt).not.toHaveBeenCalled();
  });
});

function authHarness() {
  const dependencies = {
    sessions: {
      createSession: vi
        .fn<AuthDependencies["sessions"]["createSession"]>()
        .mockResolvedValue(undefined),
      hasSession: vi.fn<AuthDependencies["sessions"]["hasSession"]>().mockResolvedValue(false),
      deleteSession: vi
        .fn<AuthDependencies["sessions"]["deleteSession"]>()
        .mockResolvedValue(undefined),
      consumeRateLimit: vi
        .fn<AuthDependencies["sessions"]["consumeRateLimit"]>()
        .mockResolvedValue(true),
    },
    tokens: {
      readAdmin: vi.fn<AuthDependencies["tokens"]["readAdmin"]>().mockResolvedValue(undefined),
      writeAdmin: vi.fn<AuthDependencies["tokens"]["writeAdmin"]>().mockResolvedValue(undefined),
      clearAdmin: vi.fn<AuthDependencies["tokens"]["clearAdmin"]>().mockResolvedValue(undefined),
      readStudent: vi.fn<AuthDependencies["tokens"]["readStudent"]>().mockResolvedValue(undefined),
      writeStudent: vi
        .fn<AuthDependencies["tokens"]["writeStudent"]>()
        .mockResolvedValue(undefined),
    },
    hashToken: (token: string) => `hash:${token}`,
    newToken: vi.fn(() => "synthetic-token"),
    verifyPassword: vi.fn(() => true),
    credentials: () => ({
      username: "test-admin",
      passwordHash: "synthetic-hash" as string | undefined,
    }),
  } satisfies AuthDependencies;
  return { dependencies, service: createAuthService(dependencies) };
}

describe("auth use cases through session contracts", () => {
  it("rejects malformed login commands before consuming rate limits or creating tokens", async () => {
    const { dependencies, service } = authHarness();
    await expect(service.login({ username: " ", password: "" }, "test-ip")).rejects.toMatchObject({
      name: "ZodError",
    });
    expect(dependencies.sessions.consumeRateLimit).not.toHaveBeenCalled();
    expect(dependencies.tokens.writeAdmin).not.toHaveBeenCalled();
  });
  it("persists a hash while passing the raw token only to the token adapter", async () => {
    const { dependencies: d, service } = authHarness();
    await service.login({ username: "test-admin", password: "synthetic-password" }, "test-ip");
    expect(d.sessions.createSession).toHaveBeenCalledWith("hash:synthetic-token");
    expect(d.tokens.writeAdmin).toHaveBeenCalledWith("synthetic-token");
    expect(d.sessions.consumeRateLimit).toHaveBeenCalledWith("login:hash:test-ip", 10, 900);
  });
  it("stops before credential checking when the login limit is reached", async () => {
    const { dependencies: d, service } = authHarness();
    d.sessions.consumeRateLimit.mockResolvedValue(false);
    await expect(
      service.login({ username: "test-admin", password: "synthetic-password" }, "test-ip"),
    ).rejects.toMatchObject({ code: "rate_limited" });
    expect(d.verifyPassword).not.toHaveBeenCalled();
    expect(d.sessions.createSession).not.toHaveBeenCalled();
  });
  it("never creates a session for an invalid password", async () => {
    const { dependencies: d, service } = authHarness();
    d.verifyPassword.mockReturnValue(false);
    await expect(
      service.login({ username: "test-admin", password: "wrong-password" }, "test-ip"),
    ).rejects.toMatchObject({
      code: "unauthenticated",
    });
    expect(d.sessions.createSession).not.toHaveBeenCalled();
    expect(d.tokens.writeAdmin).not.toHaveBeenCalled();
  });
  it("revokes the current server session before clearing its browser token", async () => {
    const { dependencies: d, service } = authHarness();
    d.tokens.readAdmin.mockResolvedValue("existing-token");
    await service.logout();
    expect(d.sessions.deleteSession).toHaveBeenCalledWith("hash:existing-token");
    expect(d.sessions.deleteSession.mock.invocationCallOrder[0]).toBeLessThan(
      d.tokens.clearAdmin.mock.invocationCallOrder[0],
    );
  });
  it("requires explicit creation of a student session", async () => {
    const { dependencies: d, service } = authHarness();
    await expect(service.studentOwner()).rejects.toMatchObject({ code: "unauthenticated" });
    expect(d.tokens.writeStudent).not.toHaveBeenCalled();
    expect(await service.studentOwner(true)).toBe("hash:synthetic-token");
    expect(d.tokens.writeStudent).toHaveBeenCalledWith("synthetic-token");
  });
  it("reuses an existing student token", async () => {
    const { dependencies: d, service } = authHarness();
    d.tokens.readStudent.mockResolvedValue("existing-student");
    expect(await service.studentOwner(true)).toBe("hash:existing-student");
    expect(d.newToken).not.toHaveBeenCalled();
    expect(d.tokens.writeStudent).not.toHaveBeenCalled();
  });
});

describe("exam use cases", () => {
  function harness() {
    const repository = {
      listExams: vi.fn<ExamRepository["listExams"]>().mockResolvedValue([]),
      findExam: vi
        .fn<ExamRepository["findExam"]>()
        .mockResolvedValue({ ...fixtureExams[0], published: false }),
      updateExam: vi.fn<ExamRepository["updateExam"]>().mockResolvedValue(false),
      createExam: vi.fn<ExamRepository["createExam"]>().mockResolvedValue(undefined),
    } satisfies ExamRepository;
    return { repository, service: createExamService(repository) };
  }
  it("does not issue an unpublished exam", async () => {
    const { service } = harness();
    await expect(service.examForAttempt("hidden")).rejects.toMatchObject({ code: "not_found" });
  });
  it.each([0, 301, 90.5])("rejects duration %s outside HTTP as well", async (durationMinutes) => {
    const { service, repository } = harness();
    await expect(
      service.configureExam("exam", { durationMinutes, published: true }),
    ).rejects.toMatchObject({ name: "ZodError" });
    expect(repository.updateExam).not.toHaveBeenCalled();
  });
  it("reports a missing exam instead of claiming a configuration was saved", async () => {
    const { service } = harness();
    await expect(
      service.configureExam("missing", {
        durationMinutes: 90,
        published: false,
        shuffleQuestions: false,
        shuffleOptions: false,
      }),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});
