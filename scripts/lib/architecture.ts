import ts from "typescript";
import { dirname, posix } from "node:path";

export interface SourceUnit {
  path: string;
  text: string;
}
export interface ArchitectureIssue {
  file: string;
  rule: string;
  message: string;
}
interface Dependency {
  target: string;
  typeOnly: boolean;
}

const moduleName = (file: string) => file.match(/^src\/modules\/([^/]+)\//)?.[1];
const layer = (file: string) =>
  file.startsWith("src/shared/domain/")
    ? "domain"
    : file.match(/^src\/modules\/[^/]+\/(domain|application|infrastructure|presentation)\//)?.[1];

const purePackages = new Set(["zod", "katex"]);

/** Follow runtime imports so a generic shared helper cannot pull server code into a client bundle. */
function clientGraphIssues(
  units: SourceUnit[],
  graph: Map<string, Dependency[]>,
  serverFiles: Set<string>,
): ArchitectureIssue[] {
  const issues: ArchitectureIssue[] = [];
  const clients = units.filter((unit) => /^\s*["']use client["'];/.test(unit.text));
  for (const client of clients) {
    const visited = new Set<string>();
    function visit(file: string, path: string[]): void {
      if (visited.has(file)) return;
      visited.add(file);
      if (serverFiles.has(file)) {
        issues.push({
          file: client.path,
          rule: "client-server-graph",
          message: [...path, file].join(" -> "),
        });
        return;
      }
      for (const dependency of graph.get(file) ?? []) {
        if (!dependency.typeOnly) visit(dependency.target, [...path, file]);
      }
    }
    visit(client.path, []);
  }
  return issues;
}

/** Check the dependency graph, not naming or formatting snapshots. */
export function architectureIssues(units: SourceUnit[]): ArchitectureIssue[] {
  const issues: ArchitectureIssue[] = [];
  const known = new Set(units.map((unit) => unit.path));
  const graph = new Map<string, Dependency[]>();
  const serverFiles = new Set<string>();
  for (const unit of units) {
    const source = ts.createSourceFile(
      unit.path,
      unit.text,
      ts.ScriptTarget.Latest,
      true,
      unit.path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const specs: { name: string; typeOnly: boolean }[] = [];
    const sourceLayer = layer(unit.path);
    const pureLayer = sourceLayer === "domain" || sourceLayer === "application";
    const visit = (node: ts.Node) => {
      const globalFetch =
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "fetch";
      const externalState =
        (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) &&
        ts.isIdentifier(node.expression) &&
        ["process", "window", "document", "localStorage", "sessionStorage"].includes(
          node.expression.text,
        );
      if (pureLayer && (globalFetch || externalState)) {
        issues.push({
          file: unit.path,
          rule: "pure-layer-io",
          message:
            "Domain/application receive external state through contracts; global HTTP, environment and browser APIs belong in adapters.",
        });
      }
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const bindings = node.importClause?.namedBindings;
        const namedTypesOnly =
          bindings &&
          ts.isNamedImports(bindings) &&
          bindings.elements.length > 0 &&
          bindings.elements.every((binding) => binding.isTypeOnly) &&
          !node.importClause?.name;
        specs.push({
          name: node.moduleSpecifier.text,
          typeOnly: Boolean(node.importClause?.isTypeOnly || namedTypesOnly),
        });
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      )
        specs.push({ name: node.moduleSpecifier.text, typeOnly: node.isTypeOnly });
      else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        if (node.arguments[0] && ts.isStringLiteral(node.arguments[0]))
          specs.push({ name: node.arguments[0].text, typeOnly: false });
        else
          issues.push({
            file: unit.path,
            rule: "literal-dynamic-import",
            message: "Use a literal module path so the dependency boundary remains verifiable.",
          });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    if (
      unit.path.startsWith("src/shared/server/") ||
      unit.path.startsWith("src/shared/infrastructure/") ||
      unit.path.startsWith("src/app/api/") ||
      ["application", "infrastructure"].includes(sourceLayer ?? "") ||
      /^src\/modules\/[^/]+\/server\.ts$/.test(unit.path) ||
      specs.some(
        (spec) =>
          !spec.typeOnly && /^(server-only$|node:|next\/headers$|@neondatabase\/)/.test(spec.name),
      )
    ) {
      serverFiles.add(unit.path);
    }
    if (
      (unit.path.endsWith("-repository.ts") ||
        unit.path.startsWith("src/shared/server/") ||
        /^src\/modules\/[^/]+\/server\.ts$/.test(unit.path)) &&
      !specs.some((spec) => spec.name === "server-only")
    )
      issues.push({
        file: unit.path,
        rule: "server-only",
        message:
          "Repositories, shared server adapters and module composition roots must import server-only.",
      });
    const dependencies: Dependency[] = [];
    for (const spec of specs) {
      let target: string | undefined;
      if (spec.name.startsWith("@/")) target = `src/${spec.name.slice(2)}`;
      else if (spec.name.startsWith("."))
        target = posix.normalize(posix.join(dirname(unit.path).replaceAll("\\", "/"), spec.name));
      if (target)
        target =
          [
            target,
            `${target}.ts`,
            `${target}.tsx`,
            `${target}/index.ts`,
            `${target}/index.tsx`,
          ].find((path) => known.has(path)) ?? target;
      const add = (rule: string, message: string) =>
        issues.push({ file: unit.path, rule, message: `${message}: ${spec.name}` });
      const targetLayer = target ? layer(target) : undefined;
      const serverEntry = target && /^src\/modules\/[^/]+\/server(?:\.ts)?$/.test(target);
      if (
        sourceLayer === "domain" &&
        ((target && targetLayer !== "domain") || (!target && !purePackages.has(spec.name)))
      )
        add("domain-independence", "Domain cannot depend on framework, transport or persistence");
      if (
        sourceLayer === "application" &&
        ((target &&
          targetLayer !== "domain" &&
          !(targetLayer === "application" && moduleName(unit.path) === moduleName(target))) ||
          (!target && !purePackages.has(spec.name)))
      )
        add(
          "application-independence",
          "Application depends on contracts and domain; concrete adapters belong to the module composition root",
        );
      const presentation =
        sourceLayer === "presentation" || unit.path.startsWith("src/shared/components/");
      if (
        presentation &&
        (targetLayer === "application" ||
          targetLayer === "infrastructure" ||
          serverEntry ||
          target?.startsWith("src/shared/server/") ||
          target?.startsWith("src/shared/infrastructure/") ||
          target?.startsWith("src/app/") ||
          /^(node:|@neondatabase\/|next\/headers$|server-only$)/.test(spec.name))
      )
        add(
          "presentation-boundary",
          "Presentation uses domain DTOs and HTTP, never server application or database modules",
        );
      if (
        (targetLayer === "infrastructure" || targetLayer === "application") &&
        moduleName(unit.path) &&
        moduleName(unit.path) !== moduleName(target!)
      )
        add(
          "module-encapsulation",
          "Cross-module orchestration belongs to server composition roots; do not import another module's application or infrastructure internals",
        );
      if (
        unit.path.startsWith("src/app/") &&
        (targetLayer === "infrastructure" ||
          targetLayer === "application" ||
          (targetLayer === "domain" && !spec.typeOnly) ||
          target === "src/shared/server/database.ts" ||
          spec.name === "zod")
      )
        add(
          "thin-transport",
          "Pages and API routes use module server APIs wired at the composition root",
        );
      if (unit.path.startsWith("src/shared/") && target?.startsWith("src/modules/"))
        add("shared-independence", "Shared code cannot depend on a business module");
      if (
        sourceLayer === "infrastructure" &&
        (targetLayer === "presentation" || target?.startsWith("src/app/"))
      )
        add(
          "infrastructure-boundary",
          "Persistence and document adapters cannot depend on UI routes",
        );
      if (target) dependencies.push({ target, typeOnly: spec.typeOnly });
    }
    graph.set(unit.path, dependencies);
  }
  const done = new Set<string>();
  const active: string[] = [];
  const reported = new Set<string>();
  function walk(file: string) {
    if (active.includes(file)) {
      const cycle = [...active.slice(active.indexOf(file)), file];
      const key = [...new Set(cycle)].sort().join("|");
      if (!reported.has(key)) {
        reported.add(key);
        issues.push({ file, rule: "runtime-cycle", message: cycle.join(" -> ") });
      }
      return;
    }
    if (done.has(file)) return;
    active.push(file);
    for (const dependency of graph.get(file) ?? [])
      if (!dependency.typeOnly && graph.has(dependency.target)) walk(dependency.target);
    active.pop();
    done.add(file);
  }
  for (const unit of units) walk(unit.path);
  return [...issues, ...clientGraphIssues(units, graph, serverFiles)];
}
