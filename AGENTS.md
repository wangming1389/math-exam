<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Học Toán project rules

Start at [docs/README.md](docs/README.md). Before changing business logic or boundaries, read [architecture](docs/architecture.md) and [coding standards](docs/coding-standards.md). For UI work, read [UI guidelines](docs/ui-guidelines.md). For validation, use [testing](docs/testing.md).

The repository maintenance skill is [maintain-hoc-toan](docs/skills/maintain-hoc-toan/SKILL.md). Apply it to feature changes, bug fixes and refactors in this repository. It does not authorize deployment, publishing or changes outside the user's requested scope.

- Use pnpm and preserve its lockfile. Read the installed Next.js documentation relevant to APIs being changed.
- Use relevant connected MCP tools/resources to retrieve context before technical decisions. Discover available capabilities, prefer the service connector when sufficient, scope queries and retain source references. Follow [MCP retrieval rules](docs/coding-standards.md#truy-xuất-ngữ-cảnh-bằng-mcp); state unavailable capabilities and continue with appropriate local docs, CLI or API fallbacks.
- Keep domain and application independent of Next.js/React/database adapters. Use the contracts in `application/ports.ts` and wire factories at the module's `server.ts`. Presentation must not import application services, repositories or server entries. API/page adapters call the module's public server API.
- Pure shared policies belong in `shared/domain`; domain/application cannot import browser/HTTP helpers from `shared/lib` or read global IO. Validate unknown commands inside use cases, not in API routes. Keep Next.js convention files at their required level; `(student)` organizes student routes without changing URLs.
- Keep answer keys, deadlines, grading and authorization on the server. Preserve attempt snapshots and revision checks.
- Reuse existing UI components and design tokens. The product is **Học Toán**; use `/icon.svg` for both header and browser tab. Use natural Vietnamese labels without ampersands or centered-dot separators. No school names on exam cards, no colored top stripes, no outer focus ring on text-entry controls.
- Add meaningful tests for changed behavior, run the relevant cases, and report the exact checks run. Do not claim a check passed without running it.
- Never put credentials, connection strings, private exam imports or browser traces into maintained docs/source. Test only generated fixture records and clean up those records.
- Deploy configuration uses DATABASE_URL, ADMIN_USERNAME and ADMIN_PASSWORD; hash the password inside the server adapter. E2E is included in pnpm verify, creates a temporary schema in the configured database, scopes every query to it and drops it afterwards. Never run E2E against public application tables or require a second database/manual enable flag.
