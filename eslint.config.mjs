import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["src/modules/**/domain/**/*.ts", "src/shared/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "next",
                "next/**",
                "react",
                "react/**",
                "react-dom",
                "react-dom/**",
                "node:*",
                "@neondatabase/**",
                "@tiptap/**",
                "mathlive",
                "@/shared/lib/**",
                "@/shared/components/**",
                "@/app/**",
                "**/application/**",
                "**/infrastructure/**",
                "**/presentation/**",
                "@/shared/server/**",
                "@/shared/infrastructure/**",
                "server-only",
              ],
              message: "Domain must remain independent of framework, HTTP, persistence and UI.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/**/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "next",
                "next/**",
                "react",
                "react/**",
                "react-dom",
                "react-dom/**",
                "node:*",
                "@neondatabase/**",
                "@tiptap/**",
                "mathlive",
                "@/shared/lib/**",
                "@/shared/components/**",
                "@/app/**",
                "**/infrastructure/**",
                "**/presentation/**",
                "@/shared/server/**",
                "@/shared/infrastructure/**",
                "**/server",
                "server-only",
              ],
              message:
                "Application uses contracts and domain; wire concrete adapters in the module server entry.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/**/presentation/**/*.{ts,tsx}", "src/shared/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/application/**",
                "**/infrastructure/**",
                "**/server",
                "@/shared/server/**",
                "@/shared/infrastructure/**",
                "@neondatabase/**",
                "next/headers",
                "node:*",
                "server-only",
              ],
              message:
                "Presentation uses domain DTOs and HTTP; server application services belong in route/page adapters.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", ".next-e2e/**", "artifacts/**", "next-env.d.ts"]),
]);
