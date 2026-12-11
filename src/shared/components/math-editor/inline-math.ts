import { Node, type NodeViewRendererProps } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import type { MathfieldElement } from "mathlive";
import { createMathField } from "./math-field";

function mathNodeView({ node: initialNode, editor, getPos }: NodeViewRendererProps) {
  const dom = document.createElement("span");
  dom.className = "math-editor-formula";
  dom.contentEditable = "false";
  dom.setAttribute("aria-busy", "true");
  dom.textContent = "Đang tải công thức…";
  let node = initialNode;
  let field: MathfieldElement | undefined;
  let displayedLatex: string = initialNode.attrs.latex;
  let destroyed = false;

  function save() {
    const pos = getPos();
    if (!field || pos === undefined || !editor.isEditable) return;
    const latex = field.getValue("latex-without-placeholders");
    if (latex === node.attrs.latex) return;
    editor.view.dispatch(
      editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, latex, template: null }),
    );
    // A rejected length-limit transaction must also restore the nested editor.
    if (node.attrs.latex !== latex)
      field.setValue(node.attrs.latex, { silenceNotifications: true });
  }

  function moveOut(event: CustomEvent<{ direction: string }>) {
    const pos = getPos();
    if (pos === undefined) return;
    const backward = ["backward", "upward"].includes(event.detail.direction);
    const target = pos + (backward ? 0 : node.nodeSize);
    editor.view.dispatch(
      editor.state.tr.setSelection(TextSelection.create(editor.state.doc, target)),
    );
    editor.view.focus();
    event.preventDefault();
  }

  function syncEditable() {
    if (field) field.readOnly = !editor.isEditable;
  }
  editor.on("update", syncEditable);

  void createMathField()
    .then((element) => {
      if (destroyed) return;
      field = element;
      field.readOnly = !editor.isEditable;
      field.addEventListener("input", save);
      field.addEventListener("move-out", moveOut);
      field.addEventListener(
        "mount",
        () => {
          if (destroyed) return;
          element.menuItems = [];
          dom.removeAttribute("aria-busy");
          displayedLatex = node.attrs.latex;
          if (node.attrs.template) {
            element.insert(node.attrs.template, {
              insertionMode: "replaceAll",
              selectionMode: "placeholder",
              silenceNotifications: true,
            });
            if (editor.view.hasFocus()) element.focus();
          } else {
            element.setValue(node.attrs.latex, { silenceNotifications: true });
          }
        },
        { once: true },
      );
      dom.replaceChildren(field);
    })
    .catch(() => {
      if (!destroyed) {
        dom.removeAttribute("aria-busy");
        dom.textContent = "Không tải được công thức. Hãy tải lại trang.";
        dom.setAttribute("role", "alert");
      }
    });

  return {
    dom,
    stopEvent: (event: Event) => dom.contains(event.target as globalThis.Node),
    ignoreMutation: () => true,
    update(next: ProseMirrorNode) {
      if (next.type !== node.type) return false;
      node = next;
      if (field) {
        field.readOnly = !editor.isEditable;
        if (displayedLatex !== next.attrs.latex) {
          displayedLatex = next.attrs.latex;
          if (field.getValue("latex-without-placeholders") !== next.attrs.latex) {
            field.setValue(next.attrs.latex, { silenceNotifications: true });
          }
        }
      }
      return true;
    },
    selectNode() {
      field?.focus();
    },
    destroy() {
      destroyed = true;
      editor.off("update", syncEditable);
      field?.removeEventListener("input", save);
      field?.removeEventListener("move-out", moveOut);
      field?.remove();
    },
  };
}

export const InlineMath = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes: () => ({ latex: { default: "" }, template: { default: null, rendered: false } }),
  parseHTML: () => [
    {
      tag: "span[data-math]",
      getAttrs: (element) => ({ latex: element.getAttribute("data-math") ?? "" }),
    },
  ],
  renderHTML: ({ node }) => ["span", { "data-math": node.attrs.latex }, `$${node.attrs.latex}$`],
  renderText: ({ node }) => `$${node.attrs.latex}$`,
  addNodeView: () => mathNodeView,
});
