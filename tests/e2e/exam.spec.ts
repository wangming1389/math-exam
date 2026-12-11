import { test, expect, type APIRequestContext } from "@playwright/test";
import { adminCredentials, loginAsAdmin } from "../support/admin";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { fixtureExams } from "../fixtures/exams";
import type { StudentAttempt } from "../../src/modules/attempts/domain/attempt";

import { testDatabase as sql } from "../support/database";
import { ORIGIN, TEST_BASE_URL, TEST_HEADERS } from "../support/environment";
const fixtureId = `e2e-${randomUUID()}`;
const attemptIds: string[] = [];
const source = fixtureExams[0];
const origin = ORIGIN;

async function start(request: APIRequestContext): Promise<StudentAttempt> {
  const response = await request.post("/api/attempts", {
    headers: origin,
    data: { examId: fixtureId, studentName: "E2E Test Student", studentClass: "9-TEST" },
  });
  expect(response.ok()).toBeTruthy();
  const attempt = await response.json();
  attemptIds.push(attempt.id);
  return attempt;
}

test.beforeAll(async () => {
  await sql`INSERT INTO math_exams (id, title, subtitle, duration_minutes, question_count, questions, source_file, sort_order)
    VALUES (${fixtureId}, 'E2E fixture', 'Test data', 90, 22, ${JSON.stringify(source.questions)}::jsonb, 'test', 999)`;
});
test.afterAll(async () => {
  for (const id of attemptIds) await sql`DELETE FROM math_attempts WHERE id = ${id}`;
  await sql`DELETE FROM math_attempts WHERE exam_id = ${fixtureId}`;
  await sql`DELETE FROM math_exams WHERE id = ${fixtureId}`;
});

test("student → autosave → reload → submit → teacher review → final score", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Đề kiểm tra", exact: true })).toBeVisible();
  // Identity is only requested after choosing an exam.
  await expect(page.getByLabel("Họ và tên", { exact: true })).toHaveCount(0);
  const card = page
    .locator(".exam-card")
    .filter({ has: page.getByRole("heading", { name: "E2E fixture", exact: true }) });
  await card.getByRole("button", { name: "Làm bài" }).click();
  await page.getByLabel("Họ và tên", { exact: true }).fill("E2E Nguyễn Minh Anh");
  await page.getByLabel("Lớp", { exact: true }).fill("9-TEST");
  const started = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/attempts") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  const initial: StudentAttempt = await (await started).json();
  attemptIds.push(initial.id);
  expect(JSON.stringify(initial)).not.toMatch(/acceptedAnswers|explanation|ownerHash/);
  await expect(page).toHaveURL(new RegExp(`/lam-bai/${initial.id}`));
  await expect(page.getByRole("heading", { name: "Làm bài kiểm tra", exact: true })).toBeVisible();
  expect(await page.locator(".katex-error").count()).toBe(0);

  for (const question of source.questions) {
    const field = page.locator(`#${question.id}`);
    if (question.kind === "choice" || question.kind === "true_false") {
      const answer = question.id === "q2" ? "B" : question.acceptedAnswers[0]; // Exactly one wrong answer.
      await field.locator(`input[value="${answer}"]`).check();
    } else if (question.kind === "short") {
      await field.locator("input").fill(question.acceptedAnswers[0].replace(".", ","));
    } else await field.locator("textarea").fill(`Bài giải thử nghiệm ${question.id}`);
  }
  await expect(page.getByText("Đã lưu trên hệ thống")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Đi đến câu hỏi" }).click();
  await expect(page.getByRole("link", { name: "Câu 1, đã trả lời", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Câu 1, đã trả lời", exact: true }).click();
  await page.screenshot({ path: "artifacts/exam-mobile.png", fullPage: true });
  await page.reload();
  await expect(page.locator('#q1 input[value="C"]')).toBeChecked();
  await expect(page.locator("#q18 input")).toHaveValue("50,2");
  const loaded = await (await page.request.get(`/api/attempts/${initial.id}`)).json();
  expect(loaded.deadlineAt).toBe(initial.deadlineAt);
  await page.locator(".submit-panel").getByRole("button", { name: "Nộp bài" }).click();
  await page.getByRole("button", { name: "Xác nhận nộp" }).click();
  await expect(page.getByText("Đã nộp bài thành công")).toBeVisible();
  await expect(page.locator(".result-score strong")).toHaveText("6,75");

  const teacher = await browser.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
  });
  const admin = await teacher.newPage();
  await admin.goto("/admin");
  await expect(admin).toHaveURL(/admin\/login/);
  const credentials = await adminCredentials();
  await admin.getByLabel("Tên đăng nhập", { exact: true }).fill(credentials.username);
  await admin.getByLabel("Mật khẩu", { exact: true }).fill(credentials.password);
  await admin.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(admin.getByRole("heading", { name: "Kết quả bài làm", exact: true })).toBeVisible();
  await admin.goto(`/admin/attempts/${initial.id}`);
  await expect(admin.getByRole("heading", { name: "E2E Nguyễn Minh Anh" })).toBeVisible();
  await admin.getByRole("button", { name: "Câu sai (1)" }).click();
  await expect(admin.locator(".review-wrong")).toHaveCount(1);
  await expect(admin.locator(".review-wrong .question-heading strong")).toHaveText("Câu 2");
  await admin.getByRole("button", { name: "Tự luận", exact: true }).click();
  const essayQuestions = source.questions.filter((q) => q.kind === "essay");
  for (let i = 0; i < essayQuestions.length; i++) {
    await admin.locator(".grading-fields input").nth(i).fill(String(essayQuestions[i].points));
  }
  await admin.getByRole("button", { name: "Lưu điểm và nhận xét" }).click();
  await expect(admin.getByText("Đã lưu điểm và nhận xét.")).toBeVisible();
  await expect(admin.locator(".review-score")).toHaveText("9,75");
  await admin.screenshot({ path: "artifacts/admin-review-desktop.png", fullPage: true });
  await admin.setViewportSize({ width: 390, height: 844 });
  expect(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await admin.screenshot({ path: "artifacts/admin-review-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Cập nhật điểm" }).click();
  await expect(page.locator(".result-score strong")).toHaveText("9,75");
  await expect(page.getByText("Đã chấm xong phần tự luận")).toBeVisible();
  expect(errors).toEqual([]);
  await admin.request.post("/api/admin/logout", { headers: origin });
  await teacher.close();
});

test("ownership, origin, stale revisions, deadline enforcement and idempotent submission", async ({
  request,
  playwright,
}) => {
  const attempt = await start(request);
  const anonymous = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
  });
  expect((await anonymous.get(`/api/attempts/${attempt.id}`)).status()).toBe(401);
  expect((await anonymous.get("/api/admin/attempts")).status()).toBe(401);
  expect(
    (
      await request.put(`/api/attempts/${attempt.id}`, {
        headers: { Origin: "https://attacker.invalid" },
        data: { answers: {}, revision: 0 },
      })
    ).status(),
  ).toBe(403);
  const second = await start(anonymous);
  expect((await anonymous.get(`/api/attempts/${attempt.id}`)).status()).toBe(404);
  expect((await request.get(`/api/attempts/${second.id}`)).status()).toBe(404);

  const saved = await request.put(`/api/attempts/${attempt.id}`, {
    headers: origin,
    data: { answers: { q1: "C" }, revision: 0 },
  });
  expect(saved.ok()).toBeTruthy();
  const revision = (await saved.json()).revision;
  expect(
    (
      await request.put(`/api/attempts/${attempt.id}`, {
        headers: origin,
        data: { answers: { q1: "A" }, revision: 0 },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await request.put(`/api/attempts/${attempt.id}`, {
        headers: origin,
        data: { answers: { q1: "Z" }, revision },
      })
    ).status(),
  ).toBe(400);
  await sql`UPDATE math_attempts SET deadline_at = now() - interval '1 second' WHERE id = ${attempt.id}`;
  const lateAnswers = Object.fromEntries(
    source.questions.filter((q) => q.kind !== "essay").map((q) => [q.id, q.acceptedAnswers[0]]),
  );
  const submitted = await request.post(`/api/attempts/${attempt.id}/submit`, {
    headers: origin,
    data: { answers: lateAnswers, revision },
  });
  expect(submitted.ok()).toBeTruthy();
  const result = await submitted.json();
  expect(result.submissionReason).toBe("timeout");
  expect(result.score).toBe(0.25); // Late correct answers do not replace the previously saved single answer.
  expect(result.questions).toEqual([]);
  const duplicate = await request.post(`/api/attempts/${attempt.id}/submit`, {
    headers: origin,
    data: { answers: {}, revision: 0 },
  });
  expect((await duplicate.json()).submittedAt).toBe(result.submittedAt);
  await anonymous.dispose();
});

test("exam settings preserve active attempt snapshots", async ({ request, playwright }) => {
  const attempt = await start(request);
  const teacher = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
  });
  await loginAsAdmin(teacher);
  expect(
    (
      await teacher.patch(`/api/admin/exams/${fixtureId}`, {
        headers: origin,
        data: { durationMinutes: 45, published: false },
      })
    ).ok(),
  ).toBeTruthy();
  const unchanged = await (await request.get(`/api/attempts/${attempt.id}`)).json();
  expect(unchanged.deadlineAt).toBe(attempt.deadlineAt);
  expect(
    (
      await request.post("/api/attempts", {
        headers: origin,
        data: { examId: fixtureId, studentName: "E2E Hidden", studentClass: "TEST" },
      })
    ).status(),
  ).toBe(404);
  await teacher.patch(`/api/admin/exams/${fixtureId}`, {
    headers: origin,
    data: { durationMinutes: 45, published: true },
  });
  const next = await start(request);
  expect((Date.parse(next.deadlineAt) - Date.parse(next.startedAt)) / 60000).toBe(45);
  await teacher.post("/api/admin/logout", { headers: origin });
  await teacher.dispose();
});

test("responsive pages fit mobile, tablet and desktop", async ({ page }) => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Đề kiểm tra", exact: true })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: `artifacts/home-${width}.png`, fullPage: true });
  }
});

test("automatically submits when the countdown reaches zero", async ({ page, request }) => {
  const attempt = await start(request);
  await sql`UPDATE math_attempts SET deadline_at = now() + interval '3 seconds' WHERE id = ${attempt.id}`;
  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto(`/lam-bai/${attempt.id}`);
  await expect(page.getByText("Đã tự nộp khi hết giờ")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".result-score strong")).toHaveText("0");
});

test("public pages meet automated WCAG AA checks", async ({ page }) => {
  for (const route of ["/", "/admin/login"]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      })),
    ).toEqual([]);
  }
});
