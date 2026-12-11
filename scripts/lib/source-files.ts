import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import type { SourceUnit } from "./architecture";

export async function sourceFiles(root = process.cwd()): Promise<SourceUnit[]> {
  const result: SourceUnit[] = [];
  async function visit(directory: string) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (/\.tsx?$/.test(file))
        result.push({
          path: relative(root, file).replaceAll("\\", "/"),
          text: await readFile(file, "utf8"),
        });
    }
  }
  await visit(join(root, "src"));
  return result;
}
