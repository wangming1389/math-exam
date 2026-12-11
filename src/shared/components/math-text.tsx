import katex from "katex";
import { Fragment } from "react";

/** Only KaTeX-generated, untrusted-mode markup is inserted. Prose is escaped by React. */
export function MathText({ text, className = "" }: { text: string; className?: string }) {
  const pieces = text.split(/(\$[^$]+\$)/g);
  return (
    <span className={`math-text ${className}`}>
      {pieces.map((piece, i) => {
        if (piece.startsWith("$") && piece.endsWith("$")) {
          const html = katex.renderToString(piece.slice(1, -1), {
            throwOnError: false,
            trust: false,
            strict: "ignore",
            output: "htmlAndMathml",
          });
          return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
        }
        return <Fragment key={i}>{piece}</Fragment>;
      })}
    </span>
  );
}
