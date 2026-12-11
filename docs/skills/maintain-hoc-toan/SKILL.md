---
name: maintain-hoc-toan
description: Maintain features, fix bugs and refactor this Học Toán repository using its module boundaries, exam invariants and validation workflow. Use for repository changes, not for unrelated projects or deployment authorization.
---

# Maintain Học Toán

Use the repository's existing implementation and the user's current scope. Read [coding standards](../../coding-standards.md) for code changes; read [UI guidelines](../../ui-guidelines.md) for visual work. Read [architecture](../../architecture.md) when changing use cases, persistence or module dependencies.

Preserve server grading, immutable attempt snapshots, server deadlines, revision checks and the student DTO projection. Reuse the existing form controls, theme tokens and `/icon.svg`; do not reintroduce a second logo or browser answer keys.

Keep application factories independent of Next.js, HTTP and concrete infrastructure. Add or change specific contracts in `application/ports.ts`; wire adapters at the module's `server.ts`. Keep grading policies in domain and HTTP error translation at the transport boundary. Reuse `SelectField`, `SwitchField` and `ShuffleSettings` when extending forms.

Use relevant connected MCP tools/resources to retrieve documentation, repository context, issues, schema or data before technical decisions. Discover available capabilities, keep queries scoped and retain source references. Follow the [MCP retrieval rules](../../coding-standards.md#truy-xuất-ngữ-cảnh-bằng-mcp), including version checks and fallbacks when a connector is unavailable.

Use pnpm. Choose tests from [testing](../../testing.md), add cases for meaningful new behavior, and run them. `pnpm architecture:check` verifies dependency boundaries; it does not replace business tests. Report exact validation results and any remaining limitation.

Use generated test fixtures in the automatically created temporary schema. Every E2E query must stay in that schema, with no public fallback; cleanup drops the schema after success or failure. Keep the three-variable deploy setup (DATABASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD) and internal server password hashing. Do not reset user submissions, weaken authentication or put private imports/secrets into public docs. Follow the user's authorization for external actions; this skill does not authorize publishing or deployment.
