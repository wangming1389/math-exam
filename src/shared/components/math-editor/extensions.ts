import { Extension } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import HardBreak from "@tiptap/extension-hard-break";
import { UndoRedo } from "@tiptap/extensions";
import { Plugin } from "@tiptap/pm/state";
import { serializeMathDocument } from "@/shared/lib/math-input";
import { InlineMath } from "./inline-math";

export function mathEditorExtensions(maxLength: number, onLimit: (value: string) => void) {
  return [
    Document,
    Paragraph,
    Text,
    HardBreak,
    UndoRedo,
    InlineMath,
    Extension.create({
      name: "mathLengthLimit",
      addProseMirrorPlugins: () => [
        new Plugin({
          filterTransaction(transaction, state) {
            if (!transaction.docChanged) return true;
            if (serializeMathDocument(transaction.doc.toJSON()).length <= maxLength) return true;
            onLimit(serializeMathDocument(state.doc.toJSON()));
            return false;
          },
        }),
      ],
    }),
  ];
}
