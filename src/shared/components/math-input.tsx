"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Slice } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import {
  MATH_TOOLS,
  mathSnippet,
  parseMathDocument,
  serializeMathDocument,
  type MathTool,
} from "@/shared/lib/math-input";
import { mathEditorExtensions } from "./math-editor/extensions";
import { focusedMathField } from "./math-editor/math-field";

export function MathInput({
  label,
  value,
  onChange,
  disabled,
  maxLength = 12000,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  maxLength?: number;
  compact?: boolean;
}) {
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const [limitValue, setLimitValue] = useState<string | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: mathEditorExtensions(maxLength, setLimitValue),
    content: parseMathDocument(value),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": label,
        "aria-multiline": "true",
        "aria-describedby": `${id}-hint`,
      },
      // Paste text, not arbitrary HTML. Stored math is converted into editable formula nodes.
      handlePaste(view, event) {
        const text = event.clipboardData?.getData("text/plain");
        if (!text) return false;
        event.preventDefault();
        const doc = view.state.schema.nodeFromJSON(parseMathDocument(text));
        view.dispatch(
          closeHistory(view.state.tr.replaceSelection(Slice.maxOpen(doc.content)))
            .setMeta("paste", true)
            .setMeta("uiEvent", "paste"),
        );
        return true;
      },
    },
    onUpdate: ({ editor, transaction }) => {
      if (!transaction.docChanged) return;
      setLimitValue(null);
      const next = serializeMathDocument(editor.getJSON());
      if (next !== value) onChange(next);
    },
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (editor.isEditable === disabled) editor.setEditable(!disabled);
    if (serializeMathDocument(editor.getJSON()) !== value) {
      editor.commands.setContent(parseMathDocument(value), { emitUpdate: false });
    }
  }, [editor, disabled, value]);

  function insert(tool: MathTool) {
    if (!editor || disabled) return;
    const math = focusedMathField(container.current);
    if (math) {
      math.insert(mathSnippet(tool).template, { selectionMode: "placeholder", focus: true });
      return;
    }
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, "", (node) =>
      String(node.attrs.latex ?? ""),
    );
    const snippet = mathSnippet(tool, selected);
    editor.chain().focus().insertContent({ type: "inlineMath", attrs: snippet }).run();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLElement) || !event.target.closest(".tiptap")) return;
    if (
      event.nativeEvent.isComposing ||
      !event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const tool = MATH_TOOLS.find((item) => item.key === event.code);
    if (!tool) return;
    event.preventDefault();
    event.stopPropagation();
    insert(tool.id);
  }

  return (
    <div
      ref={container}
      className={`math-input${compact ? " math-input-compact" : ""}`}
      onKeyDownCapture={handleKeyDown}
    >
      <div className="math-input-surface" aria-disabled={disabled}>
        <div className="math-input-tools" role="group" aria-label={`Chèn công thức cho ${label}`}>
          {MATH_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              className="math-input-tool"
              aria-label={`Chèn ${tool.label.toLocaleLowerCase("vi-VN")}`}
              aria-keyshortcuts={tool.shortcut}
              title={`${tool.label} (${tool.shortcut})`}
              disabled={disabled || !editor}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insert(tool.id)}
            >
              <span className="math-input-symbol" aria-hidden="true">
                {tool.symbol}
              </span>
              <span>{tool.label}</span>
            </button>
          ))}
        </div>
        <EditorContent editor={editor} />
      </div>
      <div className="math-input-meta">
        <details className="math-input-help">
          <summary>Phím tắt</summary>
          <ul>
            {MATH_TOOLS.map((tool) => (
              <li key={tool.id}>
                <kbd>{tool.shortcut}</kbd>
                <span>{tool.label}</span>
              </li>
            ))}
          </ul>
          <p>
            Trên Mac dùng phím ⌥ thay Alt. Trong công thức, dùng Tab để chuyển ô và phím → ở cuối để
            viết tiếp văn bản.
          </p>
        </details>
        <span className="input-help">
          {value.length.toLocaleString("vi-VN")}/{maxLength.toLocaleString("vi-VN")} ký tự
        </span>
      </div>
      <p id={`${id}-hint`} className="input-help">
        Viết nội dung và chèn công thức ngay tại con trỏ. Bấm vào công thức để sửa.
      </p>
      {limitValue === value && (
        <p className="math-input-error" role="alert">
          Nội dung tối đa {maxLength.toLocaleString("vi-VN")} ký tự.
        </p>
      )}
    </div>
  );
}
