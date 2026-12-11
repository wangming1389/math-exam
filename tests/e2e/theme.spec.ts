import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { loginAsAdmin } from "../support/admin";
import { fixtureExams } from "../fixtures/exams";

import { testDatabase as sql } from "../support/database";
import { ORIGIN } from "../support/environment";
const fixtureId = `theme-${randomUUID()}`;
const attempts: string[] = [];
const origin = ORIGIN;

test.beforeAll(async () => {
  await sql`INSERT INTO math_exams (id,title,subtitle,duration_minutes,question_count,questions,source_file,sort_order)
    VALUES (${fixtureId},'Theme test','Synthetic fixture',90,22,${JSON.stringify(fixtureExams[0].questions)}::jsonb,'theme-test',999)`;
});
test.afterAll(async () => {
  for (const id of attempts) await sql`DELETE FROM math_attempts WHERE id = ${id}`;
  await sql`DELETE FROM math_exams WHERE id = ${fixtureId}`;
});

test("follows the device, remembers explicit choices and synchronizes tabs", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const toggle = page.getByRole("switch", { name: "Giao diện tối", exact: true });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const second = await context.newPage();
  await second.goto("/");
  await expect(second.locator("html")).toHaveAttribute("data-theme", "light");
  await second.getByRole("switch", { name: "Giao diện tối", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await second.close();
});

test("works when browser storage is unavailable", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    Storage.prototype.setItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("switch", { name: "Giao diện tối", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("switching themes preserves exam answers and the server deadline on mobile", async ({
  page,
}) => {
  const response = await page.request.post("/api/attempts", {
    headers: origin,
    data: { examId: fixtureId, studentName: "Theme test", studentClass: "TEST" },
  });
  expect(response.ok()).toBe(true);
  const attempt = await response.json();
  attempts.push(attempt.id);
  await page.setViewportSize({ width: 360, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`/lam-bai/${attempt.id}`);
  await page.locator('#q1 input[value="C"]').check();
  await expect(page.getByText("Đã lưu trên hệ thống")).toBeVisible();
  await page.getByRole("switch", { name: "Giao diện tối", exact: true }).click();
  await expect(page.locator('#q1 input[value="C"]')).toBeChecked();
  const after = await (await page.request.get(`/api/attempts/${attempt.id}`)).json();
  expect(after.deadlineAt).toBe(attempt.deadlineAt);
  expect(after.answers.q1).toBe("C");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('#q1 input[value="C"]')).toBeChecked();
});

test("both themes fit mobile and desktop and pass public WCAG AA checks", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const route of ["/", "/admin/login"]) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(
        result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.failureSummary) })),
      ).toEqual([]);
      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        await page.screenshot({
          path: `artifacts/theme-${theme}-${route === "/" ? "home" : "login"}-${width}.png`,
          fullPage: true,
        });
      }
    }
  }
});

test("the protected admin pages use the same remembered theme", async ({ page }) => {
  await loginAsAdmin(page.request);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/admin/exams");
  await page.locator(".settings-card").first().waitFor();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const cardBackground = await page
    .locator(".settings-card")
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(Math.max(...cardBackground.match(/\d+/g)!.slice(0, 3).map(Number))).toBeLessThan(80);
  await page.screenshot({ path: "artifacts/theme-admin-dark.png", fullPage: true });
  await page.setViewportSize({ width: 360, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("switch", { name: "Giao diện tối", exact: true }).click();
  await page.goto("/admin/exams/import");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.request.post("/api/admin/logout", { headers: origin });
});
