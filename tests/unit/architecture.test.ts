import { describe, expect, it } from "vitest";
import { architectureIssues, type SourceUnit } from "../../scripts/lib/architecture";
import { sourceFiles } from "../../scripts/lib/source-files";

describe("architecture boundaries", () => {
  it("keeps the actual source graph inside the documented boundaries", async () => {
    expect(architectureIssues(await sourceFiles())).toEqual([]);
  });
  it.each([
    [
      "src/modules/exams/application/service.ts",
      'import {find} from "../infrastructure/repository";',
      "application-independence",
    ],
    [
      "src/modules/auth/application/service.ts",
      'import {cookies} from "next/headers";',
      "application-independence",
    ],
    [
      "src/modules/attempts/application/service.ts",
      'import {AppError} from "@/shared/server/http";',
      "application-independence",
    ],
    [
      "src/modules/exams/application/service.ts",
      'import {examForAttempt} from "../server";',
      "application-independence",
    ],
    [
      "src/modules/admin/presentation/page.tsx",
      'import {startAttempt} from "@/modules/attempts/server";',
      "presentation-boundary",
    ],
    [
      "src/app/page.tsx",
      'import {createExamService} from "@/modules/exams/application/exam-service";',
      "thin-transport",
    ],
    ["src/modules/auth/server.ts", "export const isAdmin=()=>false;", "server-only"],
    [
      "src/modules/exams/domain/policy.ts",
      'import {cookies} from "next/headers";',
      "domain-independence",
    ],
    [
      "src/modules/exams/domain/policy.ts",
      'import {find} from "../infrastructure/repository";',
      "domain-independence",
    ],
    [
      "src/modules/admin/presentation/page.tsx",
      'import {database} from "@/shared/server/database";',
      "presentation-boundary",
    ],
    [
      "src/modules/admin/presentation/page.tsx",
      'import {save} from "@/modules/attempts/application/service";',
      "presentation-boundary",
    ],
    [
      "src/modules/attempts/application/service.ts",
      'import {find} from "@/modules/exams/infrastructure/repository";',
      "module-encapsulation",
    ],
    [
      "src/app/api/test/route.ts",
      'import {find} from "@/modules/exams/infrastructure/repository";',
      "thin-transport",
    ],
    [
      "src/shared/lib/util.ts",
      'import {Question} from "@/modules/exams/domain/exam";',
      "shared-independence",
    ],
    [
      "src/modules/exams/infrastructure/exam-repository.ts",
      "export const find=()=>null;",
      "server-only",
    ],
    [
      "src/modules/exams/infrastructure/adapter.ts",
      'import View from "../presentation/view";',
      "infrastructure-boundary",
    ],
  ])("rejects dependency from %s to %s (%s)", (path, text, rule) => {
    expect(architectureIssues([{ path, text }]).some((issue) => issue.rule === rule)).toBe(true);
  });
  it("detects runtime cycles but permits type-only references", () => {
    const units: SourceUnit[] = [
      { path: "src/shared/lib/a.ts", text: 'import {b} from "./b"; export const a=b;' },
      { path: "src/shared/lib/b.ts", text: 'import {a} from "./a"; export const b=a;' },
    ];
    expect(architectureIssues(units).some((issue) => issue.rule === "runtime-cycle")).toBe(true);
    expect(
      architectureIssues(
        units.map((unit) => ({ ...unit, text: unit.text.replace("import {", "import type {") })),
      ),
    ).toEqual([]);
  });
});
