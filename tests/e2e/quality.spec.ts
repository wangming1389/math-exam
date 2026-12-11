import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createHash, randomUUID } from "node:crypto";
import { BRAND } from "../../src/shared/lib/brand";
import { fixtureExams } from "../fixtures/exams";
import { adminCredentials, loginAsAdmin } from "../support/admin";
import { cleanupRateLimits, testDatabase as sql } from "../support/database";
import { ORIGIN, TEST_BASE_URL, testIp } from "../support/environment";

test("branding uses the favicon asset and cards and focused inputs follow the UI rules", async ({
  page,
}) => {
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    await expect(page).toHaveTitle(`Đề kiểm tra | ${BRAND.name}`);
    const logo = page.locator(".logo");
    await expect(logo).toContainText(BRAND.name);
    const image = logo.locator("img");
    const icon = page.locator('link[rel="icon"][type="image/svg+xml"]');
    const imagePath = new URL((await image.getAttribute("src"))!, TEST_BASE_URL).pathname;
    const iconPath = new URL((await icon.getAttribute("href"))!, TEST_BASE_URL).pathname;
    expect(imagePath).toBe(BRAND.icon);
    expect(iconPath).toBe(imagePath);
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
      .toBe(true);
    expect(await page.locator("body").innerText()).not.toMatch(/Mộc Toán|&|THCS|THPT/);
    for (const card of await page.locator(".exam-card").all()) {
      const borders = await card.evaluate((el) => {
        const css = getComputedStyle(el);
        return {
          top: css.borderTopWidth,
          side: css.borderLeftWidth,
          topColor: css.borderTopColor,
          sideColor: css.borderLeftColor,
        };
      });
      expect(borders.top).toBe(borders.side);
      expect(borders.topColor).toBe(borders.sideColor);
    }
    await page.goto("/admin/login");
    const input = page.getByLabel("Tên đăng nhập", { exact: true });
    const before = await input.evaluate((el) => getComputedStyle(el).borderColor);
    await input.focus();
    // Wait for the CSS transition before checking the settled focus treatment.
    await expect
      .poll(() => input.evaluate((el) => getComputedStyle(el).borderColor))
      .not.toBe(before);
    const focus = await input.evaluate((el) => {
      const css = getComputedStyle(el);
      return { shadow: css.boxShadow, outline: css.outlineStyle };
    });
    expect(focus).toEqual({ shadow: "none", outline: "none" });
  }
});

test("admin sessions reject malformed credentials and forged or revoked cookies", async ({
  request,
  playwright,
}) => {
  const credentials = await adminCredentials();
  expect(
    (await request.post("/api/admin/login", { headers: ORIGIN, data: { username: "" } })).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/admin/login", {
        headers: ORIGIN,
        data: { ...credentials, password: "invalid-test-password" },
      })
    ).status(),
  ).toBe(401);
  await loginAsAdmin(request);
  const state = await request.storageState();
  const cookie = state.cookies.find((item) => item.name === "math_admin")!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.sameSite).toBe("Lax");
  expect(cookie.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
  const replay = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    storageState: state,
  });
  const forged = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: { Cookie: "math_admin=forged-token" },
  });
  try {
    expect((await forged.get("/api/admin/attempts")).status()).toBe(401);
    expect((await replay.get("/api/admin/attempts")).status()).toBe(200);
    expect((await request.post("/api/admin/logout", { headers: ORIGIN })).status()).toBe(200);
    expect((await replay.get("/api/admin/attempts")).status()).toBe(401);
    expect((await request.get("/api/admin/attempts")).status()).toBe(401);
  } finally {
    await replay.dispose();
    await forged.dispose();
    await request.post("/api/admin/logout", { headers: ORIGIN });
  }
});

test("login rate limiting blocks the eleventh attempt and recovers after the window", async ({
  playwright,
}) => {
  const ip = testIp();
  const client = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: { "x-vercel-forwarded-for": ip },
  });
  const credentials = await adminCredentials();
  try {
    for (let i = 0; i < 10; i++) {
      expect(
        (
          await client.post("/api/admin/login", {
            headers: ORIGIN,
            data: { ...credentials, password: "invalid-test-password" },
          })
        ).status(),
      ).toBe(401);
    }
    expect(
      (await client.post("/api/admin/login", { headers: ORIGIN, data: credentials })).status(),
    ).toBe(429);
    const key = `login:${createHash("sha256").update(ip).digest("hex")}`;
    await sql`UPDATE math_rate_limits SET reset_at = now() - interval '1 second' WHERE key = ${key}`;
    await loginAsAdmin(client);
  } finally {
    await client.post("/api/admin/logout", { headers: ORIGIN });
    await client.dispose();
    await cleanupRateLimits(ip);
  }
});

test("grading validates essay points, rejects stale reviews and only publishes a complete total", async ({
  request,
  playwright,
}) => {
  const id = `grading-${randomUUID()}`;
  const source = fixtureExams[0];
  const teacherIp = testIp();
  const teacher = await playwright.request.newContext({
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: { "x-vercel-forwarded-for": teacherIp },
  });
  // This fixture belongs exclusively to this test; no production exam is modified.
  await sql`INSERT INTO math_exams (id,title,subtitle,duration_minutes,question_count,questions,source_file,sort_order)
    VALUES (${id},'Grading validation','Synthetic fixture',90,22,${JSON.stringify(source.questions)}::jsonb,'grading-test',999)`;
  try {
    await loginAsAdmin(teacher);
    const started = await request.post("/api/attempts", {
      headers: ORIGIN,
      data: { examId: id, studentName: "Grading test", studentClass: "TEST" },
    });
    expect(started.status()).toBe(200);
    const attempt = await started.json();
    const answers = Object.fromEntries(
      source.questions.map((q) => [
        q.id,
        q.kind === "essay" ? "Test solution" : q.acceptedAnswers[0],
      ]),
    );
    const submitted = await request.post(`/api/attempts/${attempt.id}/submit`, {
      headers: ORIGIN,
      data: { answers, revision: 0, score: 10, reviewed: true },
    });
    const initial = await submitted.json();
    expect(initial.score).toBe(7);
    expect(initial.reviewed).toBe(false);
    const route = `/api/admin/attempts/${attempt.id}`;
    const essay = source.questions.find((q) => q.kind === "essay")!;
    const item = { questionId: essay.id, points: 0.25, feedback: "Partial credit" };
    const invalidItems = [
      [{ ...item, questionId: "q1" }],
      [{ ...item, points: -0.25 }],
      [{ ...item, points: essay.points + 0.25 }],
      [{ ...item, points: 0.123 }],
      [item, item],
    ];
    for (const items of invalidItems) {
      expect(
        (
          await teacher.patch(route, {
            headers: ORIGIN,
            data: { revision: initial.revision, items },
          })
        ).status(),
      ).toBe(400);
    }
    const partialResponse = await teacher.patch(route, {
      headers: ORIGIN,
      data: { revision: initial.revision, items: [item] },
    });
    expect(partialResponse.status()).toBe(200);
    const partial = await partialResponse.json();
    expect(partial.score).toBe(7.25);
    expect(partial.reviewed).toBe(false);
    expect((await (await request.get(`/api/attempts/${attempt.id}`)).json()).score).toBe(7);
    expect(
      (
        await teacher.patch(route, {
          headers: ORIGIN,
          data: { revision: initial.revision, items: [item] },
        })
      ).status(),
    ).toBe(409);
    const finalResponse = await teacher.patch(route, {
      headers: ORIGIN,
      data: {
        revision: partial.revision,
        items: source.questions
          .filter((q) => q.kind === "essay")
          .map((q) => ({ questionId: q.id, points: q.points, feedback: "Correct" })),
      },
    });
    expect(finalResponse.status()).toBe(200);
    const final = await (await request.get(`/api/attempts/${attempt.id}`)).json();
    expect(final.score).toBe(10);
    expect(final.reviewed).toBe(true);
    expect(JSON.stringify(final)).not.toMatch(/acceptedAnswers|explanation|ownerHash|grades/);
  } finally {
    await teacher.post("/api/admin/logout", { headers: ORIGIN });
    await teacher.dispose();
    await sql`DELETE FROM math_attempts WHERE exam_id = ${id}`;
    await sql`DELETE FROM math_exams WHERE id = ${id}`;
    await cleanupRateLimits(teacherIp);
  }
});

test("uses Be Vietnam Pro font and keeps admin dashboard accessible, responsive and polished", async ({
  page,
}) => {
  await loginAsAdmin(page.request);
  try {
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/admin");
      await expect(
        page.getByRole("heading", { name: "Kết quả bài làm", exact: true }),
      ).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/KHÔNG GIAN GIÁO VIÊN/i);
      await expect(page.locator(".stat-card svg")).toHaveCount(0);
      await expect(page.locator(".stat-card small")).toHaveCount(0);

      const typography = await page.evaluate(() => {
        const bodyCss = getComputedStyle(document.body);
        const select = document.querySelector<HTMLSelectElement>(
          'select[aria-label="Lọc trạng thái"]',
        );
        const selectCss = select ? getComputedStyle(select) : null;
        return {
          fontFamily: bodyCss.fontFamily,
          fontSize: parseFloat(bodyCss.fontSize),
          selectPaddingRight: selectCss ? parseFloat(selectCss.paddingRight) : 0,
          selectCursor: selectCss ? selectCss.cursor : "",
        };
      });
      expect(typography.fontFamily.toLowerCase()).toContain("be vietnam pro");
      expect(typography.fontSize).toBeGreaterThanOrEqual(14);
      expect(typography.fontSize).toBeLessThan(16);
      expect(typography.selectPaddingRight).toBeGreaterThanOrEqual(36);
      expect(typography.selectCursor).toBe("pointer");

      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(
        axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.failureSummary) })),
      ).toEqual([]);

      await page.screenshot({
        path: `artifacts/admin-dashboard-${theme}-1440.png`,
        fullPage: true,
      });

      await page.setViewportSize({ width: 360, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      if (theme === "light") {
        await page.screenshot({
          path: "artifacts/admin-dashboard-light-360.png",
          fullPage: true,
        });
      }
    }
  } finally {
    await page.request.post("/api/admin/logout", { headers: ORIGIN });
  }
});
