import { architectureIssues } from "./lib/architecture";
import { sourceFiles } from "./lib/source-files";
const files = await sourceFiles();
const issues = architectureIssues(files);
for (const issue of issues) console.error(`${issue.file} [${issue.rule}] ${issue.message}`);
if (issues.length) process.exitCode = 1;
else console.log(`Architecture checks passed for ${files.length} source files.`);
