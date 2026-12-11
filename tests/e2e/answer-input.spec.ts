import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import type { StudentAttempt } from "../../src/modules/attempts/domain/attempt";
import { fixtureExams } from "../fixtures/exams";
import { testDatabase as sql } from "../support/database";
import { ORIGIN, TEST_BASE_URL, testIp } from "../support/environment";
import { loginAsAdmin } from "../support/admin";
import type { MathfieldElement } from "mathlive";

const fixtureId = `input-${randomUUID()}`;

test.beforeAll(async () => {
  await sql`INSERT INTO math_exams (id,title,subtitle,duration_minutes,question_count,questions,source_file,sort_order)
    VALUES (${fixtureId},'Answer input test','Synthetic fixture',90,22,${JSON.stringify(fixtureExams[0].questions)}::jsonb,'input-test',999)`;
});
test.afterAll(async () => {
  await sql`DELETE FROM math_attempts WHERE exam_id = ${fixtureId}`;
  await sql`DELETE FROM math_exams WHERE id = ${fixtureId}`;
});

async function start(page: Page): Promise<StudentAttempt> {
  const response = await page.request.post("/api/attempts", {
    headers: ORIGIN,
    data: { examId: fixtureId, studentName: "Input test", studentClass: "TEST" },
  });
  expect(response.ok()).toBe(true);
  const attempt: StudentAttempt = await response.json();
  await page.goto(`/lam-bai/${attempt.id}`);
  await expect(page.locator("#e1 .tiptap")).toBeVisible();
  return attempt;
}

test("clear controls use one label and clear only their own answer", async ({ page }) => {
  await start(page);
  await page.locator('#q1 input[value="C"]').check();
  await page.locator('#q13a input[value="true"]').check();
  await page.locator('#q13b input[value="false"]').check();
  await page.locator("#q15 input").fill("10");
  await expect(page.locator(".clear-answer")).toHaveText(Array(4).fill("Xóa câu trả lời"));
  await page.locator("#q13a").getByRole("button", { name: "Xóa câu trả lời", exact: true }).click();
  await expect(page.locator("#q13a input:checked")).toHaveCount(0);
  await expect(page.locator('#q13b input[value="false"]')).toBeChecked();
  await page.locator("#q1").getByRole("button", { name: "Xóa câu trả lời", exact: true }).click();
  await page.locator("#q15").getByRole("button", { name: "Xóa câu trả lời", exact: true }).click();
  await expect(page.locator("#q1 input:checked")).toHaveCount(0);
  await expect(page.locator("#q15 input")).toHaveValue("");
  await expect(page.getByText("Đã lưu trên hệ thống")).toBeVisible();
  await page.reload();
  await expect(page.locator("#q13a input:checked")).toHaveCount(0);
  await expect(page.locator('#q13b input[value="false"]')).toBeChecked();
  await expect(page.locator("#q15 input")).toHaveValue("");
});

test("a malformed browser draft cannot replace saved answers or crash the exam room", async ({
  page,
}) => {
  const attempt = await start(page);
  const saved = await page.request.put(`/api/attempts/${attempt.id}`, {
    headers: ORIGIN,
    data: { answers: { q1: "C" }, revision: attempt.revision },
  });
  expect(saved.ok()).toBe(true);
  const snapshot: StudentAttempt = await saved.json();
  await page.evaluate(
    ({ id, revision }) => {
      sessionStorage.setItem(
        `math-draft-${id}`,
        JSON.stringify({ revision, answers: { q1: { text: "A" }, e1: [] } }),
      );
    },
    { id: attempt.id, revision: snapshot.revision },
  );
  await page.reload();
  await expect(page.locator('#q1 input[value="C"]')).toBeChecked();
  await expect(page.locator("#e1 .tiptap")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Làm bài kiểm tra", exact: true })).toBeVisible();
});

test("math shortcuts preserve selections, autosave, survive reload and render in admin review", async ({
  page,
  browser,
}) => {
  const attempt = await start(page);
  const field = page.locator("#e1");
  const input = field.locator(".tiptap");
  await input.fill("Ta có x");
  await input.press("End");
  await input.press("Shift+ArrowLeft");
  await input.press("Alt+1");
  const power = field.locator("math-field").nth(0);
  await expect(power).toBeFocused();
  await page.keyboard.type("3");
  await expect
    .poll(() => power.evaluate((el: MathfieldElement) => el.getValue("latex-without-placeholders")))
    .toBe("x^3");
  await power.press("End");
  await power.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Căn: ");
  await input.press("Alt+2");
  const root = field.locator("math-field").nth(1);
  await expect(root).toBeFocused();
  await page.keyboard.type("9");
  await root.press("End");
  await root.press("ArrowRight");
  await page.keyboard.insertText(" và ");
  await field.getByRole("button", { name: "Chèn phân số", exact: true }).click();
  const fraction = field.locator("math-field").nth(2);
  await expect(fraction).toBeFocused();
  await page.keyboard.type("1");
  await fraction.press("Tab");
  await page.keyboard.type("2");
  await fraction.press("End");
  await fraction.press("ArrowRight");
  await page.keyboard.insertText(" và ");
  await input.press("Alt+4");
  const subscript = field.locator("math-field").nth(3);
  await expect(subscript).toBeFocused();
  await page.keyboard.type("n");
  const expected = "Ta có $x^3$\nCăn: $\\sqrt9$ và $\\frac12$ và $x_{n}$";
  await expect(field.locator("math-field")).toHaveCount(4);
  await expect(input).not.toContainText(/\$|\\sqrt|\\frac|[{}]/);
  await input.dispatchEvent("keydown", {
    key: "1",
    code: "Digit1",
    altKey: true,
    isComposing: true,
  });
  await expect(field.locator("math-field")).toHaveCount(4);
  await expect(page.getByText("Đã lưu trên hệ thống")).toBeVisible();
  await page.reload();
  await expect(field.locator("math-field")).toHaveCount(4);
  await expect(input).not.toContainText(/\$|\\sqrt|\\frac|[{}]/);
  const loaded: StudentAttempt = await (
    await page.request.get(`/api/attempts/${attempt.id}`)
  ).json();
  expect(loaded.deadlineAt).toBe(attempt.deadlineAt);
  expect(loaded.answers.e1).toBe(expected);
  expect(
    (
      await page.request.post(`/api/attempts/${attempt.id}/submit`, {
        headers: ORIGIN,
        data: { answers: loaded.answers, revision: loaded.revision },
      })
    ).ok(),
  ).toBe(true);

  const teacher = await browser.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: { "x-vercel-forwarded-for": testIp() },
  });
  try {
    const admin = await teacher.newPage();
    await loginAsAdmin(admin.request);
    await admin.goto(`/admin/attempts/${attempt.id}`);
    await admin.getByRole("button", { name: "Tự luận", exact: true }).click();
    const review = admin
      .locator(".review-question")
      .filter({ has: admin.getByText("Bài 1", { exact: true }) });
    await expect(review.locator(".student-answer .katex")).toHaveCount(4);
    await expect(review.locator(".student-answer .katex-error")).toHaveCount(0);
  } finally {
    await teacher.request.post("/api/admin/logout", { headers: ORIGIN });
    await teacher.close();
  }
});

test("pasted math preserves surrounding prose, ignores HTML and supports undo and redo", async ({
  page,
}) => {
  const attempt = await start(page);
  const input = page.locator("#e1 .tiptap");
  await input.fill("Trước  sau");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(async () => {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob(["căn $\\sqrt{9}$ và $\\frac{1}{2}$"], { type: "text/plain" }),
        "text/html": new Blob(['<img src="missing" onerror="window.pasteExecuted=true">'], {
          type: "text/html",
        }),
      }),
    ]);
  });
  await input.press("End");
  for (let index = 0; index < 4; index++) await page.keyboard.press("ArrowLeft");
  await expect.poll(() => page.evaluate(() => window.getSelection()?.anchorOffset)).toBe(6);
  await page.keyboard.press("ControlOrMeta+v");
  await expect(input.locator("math-field")).toHaveCount(2);
  await expect(input.locator("p")).toHaveCount(1);
  await expect(input.locator('img[src*="missing"]')).toHaveCount(0);
  await expect(input).not.toContainText(/\$|\\sqrt|\\frac|[{}]/);
  await input.press("ControlOrMeta+z");
  await expect(input).toHaveText("Trước  sau");
  await expect(input.locator("math-field")).toHaveCount(0);
  await input.press("ControlOrMeta+Shift+z");
  await expect(input.locator("math-field")).toHaveCount(2);
  await expect(page.getByText("Đã lưu trên hệ thống")).toBeVisible();
  const loaded: StudentAttempt = await (
    await page.request.get(`/api/attempts/${attempt.id}`)
  ).json();
  expect(loaded.answers.e1).toBe("Trước căn $\\sqrt{9}$ và $\\frac{1}{2}$ sau");
  await page.reload();
  await expect(input.locator("math-field")).toHaveCount(2);
});

test("formula controls work on mobile in both themes and enforce the length limit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await start(page);
  const field = page.locator("#e1");
  const input = field.locator(".tiptap");
  await field.getByRole("button", { name: "Chèn căn", exact: true }).click();
  const root = field.locator("math-field");
  await expect(root).toBeFocused();
  await page.keyboard.type("x+1");
  await expect
    .poll(() => root.evaluate((el: MathfieldElement) => el.getValue("latex-without-placeholders")))
    .toBe("\\sqrt{x+1}");
  await field.getByText("Phím tắt", { exact: true }).click();
  await expect(field.locator("kbd")).toHaveText(["Alt+0", "Alt+1", "Alt+2", "Alt+3", "Alt+4"]);
  await field.getByText("Phím tắt", { exact: true }).click();
  for (const theme of ["dark", "light"]) {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const axe = await new AxeBuilder({ page })
      .include("#e1")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      axe.violations.map((violation) => ({
        id: violation.id,
        nodes: violation.nodes.map((node) => node.failureSummary),
      })),
    ).toEqual([]);
    await field.screenshot({ path: `artifacts/math-input-mobile-${theme}.png` });
    if (theme === "dark")
      await page.getByRole("switch", { name: "Giao diện tối", exact: true }).click();
  }
  const fullAnswer = "a".repeat(11999);
  await input.fill(fullAnswer);
  await input.press("End");
  await input.press("Alt+1");
  await expect(input).toHaveText(fullAnswer);
  await expect(field.getByRole("alert")).toBeVisible();
  await field.getByRole("button", { name: "Xóa câu trả lời", exact: true }).click();
  await expect(input).toHaveText("");
  await expect(field.getByRole("alert")).toHaveCount(0);
  await expect(field.locator("math-field")).toHaveCount(0);
});
