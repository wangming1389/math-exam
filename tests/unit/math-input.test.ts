import { describe, expect, it } from "vitest";
import katex from "katex";
import {
  MATH_TOOLS,
  mathSnippet,
  parseMathDocument,
  serializeMathDocument,
} from "@/shared/lib/math-input";

describe("visual math document storage", () => {
  it.each([
    "",
    "Nội dung tiếng Việt\nDòng tiếp theo\n",
    "\n\nGiả thiết\n\n",
    "Ta có $x^{2}$ và $\\sqrt{9}$.",
    "$\\frac{1}{2}$\n$x_{n}$",
    "$\\begin{aligned}x&=1\\\\\ny&=2\\end{aligned}$",
    '<img src="x" onerror="alert(1)"> $x$ <script>danger()</script>',
    "Số tiền $ và dấu { } trong văn bản",
  ])("roundtrips existing content without changing it: %s", (value) => {
    expect(serializeMathDocument(parseMathDocument(value))).toBe(value);
  });

  it("separates text and editable math without HTML", () => {
    const doc = parseMathDocument("Tính $x^{2}$.");
    expect(doc.content?.[0].content).toEqual([
      { type: "text", text: "Tính " },
      { type: "inlineMath", attrs: { latex: "x^{2}" } },
      { type: "text", text: "." },
    ]);
  });

  it("serializes line breaks and ignores transient editing attributes", () => {
    expect(
      serializeMathDocument({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "inlineMath", attrs: { latex: "x^2", template: "temporary" } },
              { type: "hardBreak" },
              { type: "text", text: "Kết luận" },
            ],
          },
        ],
      }),
    ).toBe("$x^2$\nKết luận");
  });

  it.each(MATH_TOOLS)(
    "creates a renderable $id without persisting placeholder commands",
    ({ id }) => {
      const { latex } = mathSnippet(id);
      expect(latex).not.toContain("placeholder");
      expect(() => katex.renderToString(latex, { throwOnError: true, trust: false })).not.toThrow();
    },
  );

  it("groups a selected expression when adding an exponent", () => {
    expect(mathSnippet("power", "x+1").latex).toBe("\\left(x+1\\right)^{2}");
  });

  it.each(["root", "fraction", "power"] as const)(
    "preserves nested expressions when inserting %s",
    (tool) => {
      const { latex } = mathSnippet(tool, "\\frac{1}{2}");
      expect(latex).not.toContain("placeholder");
      expect(latex).toContain("\\frac{1}{2}");
      expect(() => katex.renderToString(latex, { throwOnError: true, trust: false })).not.toThrow();
    },
  );
});
