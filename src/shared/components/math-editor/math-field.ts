import type { MathfieldElement } from "mathlive";

let runtime: Promise<typeof import("mathlive")> | undefined;

export async function createMathField() {
  runtime ??= import("mathlive").then((module) => {
    // Fonts are bundled by Next.js. No CDN, audio or compute service is needed for editing.
    module.MathfieldElement.fontsDirectory = null;
    module.MathfieldElement.soundsDirectory = null;
    module.MathfieldElement.computeEngine = null;
    return module;
  });
  const { MathfieldElement } = await runtime;
  const field = new MathfieldElement();
  field.mathVirtualKeyboardPolicy = "auto";
  field.setAttribute("aria-label", "Công thức toán");
  return field;
}

export function focusedMathField(container: HTMLElement | null): MathfieldElement | null {
  const active = document.activeElement;
  return active?.tagName === "MATH-FIELD" && container?.contains(active)
    ? (active as MathfieldElement)
    : null;
}
