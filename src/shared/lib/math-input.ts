import type { JSONContent } from "@tiptap/core";

export const MATH_TOOLS = [
  { id: "formula", label: "Công thức", symbol: "≠", shortcut: "Alt+0", key: "Digit0" },
  { id: "power", label: "Số mũ", symbol: "x²", shortcut: "Alt+1", key: "Digit1" },
  { id: "root", label: "Căn", symbol: "√", shortcut: "Alt+2", key: "Digit2" },
  { id: "fraction", label: "Phân số", symbol: "a/b", shortcut: "Alt+3", key: "Digit3" },
  { id: "subscript", label: "Chỉ số dưới", symbol: "xₙ", shortcut: "Alt+4", key: "Digit4" },
] as const;

export type MathTool = (typeof MATH_TOOLS)[number]["id"];

/** Storage stays plain text with delimited math; HTML never crosses this boundary. */
export function parseMathDocument(value: string): JSONContent {
  const paragraphs: JSONContent[] = [{ type: "paragraph", content: [] }];
  for (const token of value.split(/(\$[^$]+\$)/g)) {
    if (token.startsWith("$") && token.endsWith("$") && token.length > 2) {
      paragraphs
        .at(-1)!
        .content!.push({ type: "inlineMath", attrs: { latex: token.slice(1, -1) } });
      continue;
    }
    token.split("\n").forEach((line, index) => {
      if (index) paragraphs.push({ type: "paragraph", content: [] });
      if (line) paragraphs.at(-1)!.content!.push({ type: "text", text: line });
    });
  }
  return { type: "doc", content: paragraphs };
}

export function serializeMathDocument(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "inlineMath") {
    const latex: unknown = node.attrs?.latex;
    return typeof latex === "string" && latex ? `$${latex}$` : "";
  }
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(serializeMathDocument).join(node.type === "doc" ? "\n" : "");
}

export function mathSnippet(tool: MathTool, selected = "") {
  const base = selected || "x";
  if (tool === "formula") return { latex: base, template: selected || "\\placeholder{x}" };
  if (tool === "root")
    return {
      latex: `\\sqrt{${base}}`,
      template: `\\sqrt{\\placeholder{${base}}}`,
    };
  if (tool === "fraction")
    return {
      latex: `\\frac{${selected || "1"}}{2}`,
      template: `\\frac{${selected || "\\placeholder{1}"}}{\\placeholder{2}}`,
    };
  const grouped = selected.length > 1 ? `\\left(${selected}\\right)` : base;
  const operator = tool === "power" ? "^" : "_";
  const placeholder = tool === "power" ? "2" : "n";
  return {
    latex: `${grouped}${operator}{${placeholder}}`,
    template: `${grouped}${operator}{\\placeholder{${placeholder}}}`,
  };
}
