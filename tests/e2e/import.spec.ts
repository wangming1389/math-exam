import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../support/admin";
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fixtureExams } from "../fixtures/exams";
import type { Exam, Question } from "../../src/modules/exams/domain/exam";
import type { MathfieldElement } from "mathlive";

import { testDatabase as sql } from "../support/database";
import { ORIGIN, TEST_BASE_URL, TEST_HEADERS } from "../support/environment";
const origin = ORIGIN;
const examIds: string[] = [];
const attemptIds: string[] = [];
test.afterAll(async () => {
  for (const id of attemptIds) await sql`DELETE FROM math_attempts WHERE id = ${id}`;
  for (const id of examIds) await sql`DELETE FROM math_exams WHERE id = ${id}`;
});

test("remove a pending file and edit imported formulas directly in the content", async ({
  page,
}) => {
  await loginAsAdmin(page.request);
  const draft = structuredClone(fixtureExams[0]);
  draft.questions[0].prompt = "Tính $x^{2}$ và $\\sqrt{9}$.";
  await page.goto("/admin/exams/import");
  const file = page.getByLabel("File đề kiểm tra", { exact: true });
  const read = page.getByRole("button", { name: "Đọc và xem trước", exact: true });
  const choose = page.getByRole("button", { name: "Chọn file", exact: true });
  const upload = {
    name: "visual-edit.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(draft)),
  };
  await expect(read).toBeDisabled();
  await file.setInputFiles(upload);
  for (const width of [1280, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const chooseBox = await choose.boundingBox();
    const readBox = await read.boundingBox();
    expect(chooseBox).not.toBeNull();
    expect(readBox).not.toBeNull();
    expect(chooseBox!.width).toBeCloseTo(readBox!.width, 1);
    expect(chooseBox!.height).toBe(readBox!.height);
    expect(chooseBox!.y).toBe(readBox!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page
      .locator(".import-upload-card")
      .screenshot({ path: `artifacts/import-upload-${width}.png` });
  }
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.getByRole("button", { name: "Bỏ file đã chọn", exact: true }).click();
  await expect(read).toBeDisabled();
  expect(await file.evaluate((element: HTMLInputElement) => element.files?.length)).toBe(0);
  await file.setInputFiles(upload);
  await read.click();
  const question = page.locator(".import-question").first();
  await question.locator(":scope > summary").click();
  const prompt = question.getByRole("textbox", { name: "Nội dung câu hỏi", exact: true });
  await expect(prompt.locator("math-field")).toHaveCount(2);
  await expect(prompt).not.toContainText(/\$|\\sqrt|[{}]/);
  const power = prompt.locator("math-field").first();
  await power.click();
  await power.press("ControlOrMeta+a");
  await page.keyboard.type("y^3");
  await expect
    .poll(() =>
      power.evaluate((element: MathfieldElement) => element.getValue("latex-without-placeholders")),
    )
    .toBe("y^3");
  await page.getByRole("checkbox", { name: /Tôi đã kiểm tra nội dung/ }).check();
  await expect(page.getByRole("button", { name: "Tạo đề kiểm tra" })).toBeEnabled();
  await page.getByLabel("Tên đề", { exact: true }).fill("Updated draft title");
  await expect(page.getByRole("button", { name: "Tạo đề kiểm tra" })).toBeDisabled();
  await question.locator(":scope > summary").click();
  await question.locator(":scope > summary").click();
  await expect
    .poll(() =>
      power.evaluate((element: MathfieldElement) => element.getValue("latex-without-placeholders")),
    )
    .toBe("y^3");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await question.screenshot({ path: `artifacts/import-editor-mobile-${theme}.png` });
  }
  await page.getByRole("button", { name: "Bỏ file đã chọn", exact: true }).click();
  await expect(page.locator(".import-question")).toHaveCount(0);
  await expect(page.getByText("Chưa chọn file", { exact: true })).toBeVisible();
  await expect(read).toBeDisabled();
  // Selecting the same file again must trigger a fresh preview, without the previous edits.
  await file.setInputFiles(upload);
  await read.click();
  await page.locator(".import-question").first().locator(":scope > summary").click();
  await expect
    .poll(() =>
      page
        .getByRole("textbox", { name: "Nội dung câu hỏi", exact: true })
        .locator("math-field")
        .first()
        .evaluate((element: MathfieldElement) => element.getValue("latex-without-placeholders")),
    )
    .toBe("x^2");
  await page.request.post("/api/admin/logout", { headers: origin });
});

test("import JSON from the teacher UI, configure shuffling and grade the immutable shuffled snapshot", async ({
  page,
  playwright,
  browser,
}) => {
  await loginAsAdmin(page.request);
  const draft: Exam = { ...structuredClone(fixtureExams[0]), title: `E2E Import ${randomUUID()}` };
  await page.goto("/admin/exams/import");
  await page.getByLabel("File đề kiểm tra", { exact: true }).setInputFiles({
    name: "test-exam.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(draft)),
  });
  await page.getByRole("button", { name: "Đọc và xem trước" }).click();
  await expect(page.locator(".import-question")).toHaveCount(29);
  await expect(page.getByRole("button", { name: "Tạo đề kiểm tra" })).toBeDisabled();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "artifacts/import-mobile.png", fullPage: true });
  await page.getByRole("checkbox", { name: /Tôi đã kiểm tra nội dung/ }).check();
  const createdResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/admin/exams/import") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Tạo đề kiểm tra" }).click();
  const created = await (await createdResponse).json();
  examIds.push(created.id);
  await expect(page).toHaveURL(/\/admin\/exams$/);
  expect((await sql`SELECT published FROM math_exams WHERE id = ${created.id}`)[0].published).toBe(
    false,
  );
  const card = page
    .locator(".settings-card")
    .filter({ has: page.getByRole("heading", { name: draft.title, exact: true }) });
  await card.getByRole("switch", { name: /Xáo trộn thứ tự câu/ }).check();
  await card.getByRole("switch", { name: /Xáo trộn đáp án/ }).check();
  await card.getByRole("switch", { name: /Mở đề cho học sinh/ }).check();
  await card.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(card.getByText("Đã lưu cấu hình đề.")).toBeVisible();

  const student = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
  });
  const response = await student.post("/api/attempts", {
    headers: origin,
    data: { examId: created.id, studentName: "E2E Shuffle Student", studentClass: "TEST" },
  });
  expect(response.ok()).toBe(true);
  const attempt = await response.json();
  attemptIds.push(attempt.id);
  expect(JSON.stringify(attempt)).not.toMatch(/acceptedAnswers|explanation|ownerHash/);
  const firstOrder = attempt.questions.map((q: Question) => q.id);
  expect(firstOrder).not.toEqual(draft.questions.map((q) => q.id));
  const reload = await (await student.get(`/api/attempts/${attempt.id}`)).json();
  expect(reload.questions).toEqual(attempt.questions);
  expect(reload.deadlineAt).toBe(attempt.deadlineAt);
  const details = await (await page.request.get(`/api/admin/attempts/${attempt.id}`)).json();
  for (const question of details.questions as Question[]) {
    if (question.kind !== "choice") continue;
    const source = draft.questions.find((q) => q.id === question.id)!;
    expect(question.options!.find((o) => o.id === question.acceptedAnswers[0])!.text).toBe(
      source.options!.find((o) => o.id === source.acceptedAnswers[0])!.text,
    );
  }
  const studentContext = await browser.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
    storageState: await student.storageState(),
    viewport: { width: 390, height: 844 },
  });
  const room = await studentContext.newPage();
  await room.goto(`/lam-bai/${attempt.id}`);
  await expect(room.locator(".true-false-card")).toHaveCount(2);
  await expect(room.locator(".true-false-card .question-context")).toHaveCount(2);
  await expect(room.locator(".true-false-card .option-letter")).toHaveCount(0);
  await room.locator("#q13a").getByRole("radio", { name: "Câu 13a: Đúng", exact: true }).check();
  expect(await room.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await room
    .locator(".true-false-card")
    .first()
    .screenshot({ path: "artifacts/true-false-mobile.png" });
  await studentContext.close();
  const latest = await (await student.get(`/api/attempts/${attempt.id}`)).json();
  const answers = Object.fromEntries(
    (details.questions as Question[])
      .filter((q) => q.kind !== "essay")
      .map((q) => [q.id, q.acceptedAnswers[0]]),
  );
  const submitted = await student.post(`/api/attempts/${attempt.id}/submit`, {
    headers: origin,
    data: { answers, revision: latest.revision },
  });
  expect((await submitted.json()).score).toBe(7);
  await student.dispose();
  await page.request.post("/api/admin/logout", { headers: origin });
});

test("import endpoints require authentication and reject broken schemas", async ({ request }) => {
  expect((await request.get("/api/admin/exams/import/template")).status()).toBe(401);
  expect(
    (await request.post("/api/admin/exams/import", { headers: origin, data: {} })).status(),
  ).toBe(401);
  await loginAsAdmin(request);
  const malformed = await request.post("/api/admin/exams/import/preview", {
    headers: origin,
    multipart: {
      file: { name: "bad.json", mimeType: "application/json", buffer: Buffer.from("not json") },
    },
  });
  expect(malformed.status()).toBe(400);
  const badDraft = structuredClone(fixtureExams[0]);
  badDraft.questions[0].acceptedAnswers = [];
  expect(
    (
      await request.post("/api/admin/exams/import", {
        headers: origin,
        data: { draft: badDraft, sourceFile: "bad.json", reviewed: true },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/admin/exams/import", {
        headers: origin,
        data: { draft: fixtureExams[0], sourceFile: "valid.json", reviewed: false },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/admin/exams/import/preview", {
        headers: origin,
        multipart: {
          file: {
            name: "bad.docx",
            mimeType: "application/octet-stream",
            buffer: Buffer.from("invalid zip"),
          },
        },
      })
    ).status(),
  ).toBe(400);
  await request.post("/api/admin/logout", { headers: origin });
});

const sourceDirectory = process.env.EXAM_SOURCE_DIR ?? "D:/QUANG/data";
test("preview the supplied Word files with real answer tables and repair markers", async ({
  request,
}) => {
  test.skip(!existsSync(sourceDirectory), "Optional private Word sources are not installed.");
  await loginAsAdmin(request);
  for (const filename of (await readdir(sourceDirectory)).filter((name) =>
    name.endsWith(".docx"),
  )) {
    const response = await request.post("/api/admin/exams/import/preview", {
      headers: origin,
      multipart: {
        file: {
          name: filename,
          mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          buffer: await readFile(`${sourceDirectory}/${filename}`),
        },
      },
    });
    expect(response.ok()).toBe(true);
    const preview = await response.json();
    expect(preview.draft.questions).toHaveLength(29);
    const created = await request.post("/api/admin/exams/import", {
      headers: origin,
      data: { ...preview, reviewed: true },
    });
    if (preview.warnings.length) expect(created.status()).toBe(400);
    else {
      expect(created.ok()).toBe(true);
      examIds.push((await created.json()).id);
    }
  }
  await request.post("/api/admin/logout", { headers: origin });
});
