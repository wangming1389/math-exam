import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { strFromU8, unzipSync } from "fflate";

export type DocumentBlock =
  { kind: "paragraph"; text: string } | { kind: "table"; rows: string[][] };

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const M = "http://schemas.openxmlformats.org/officeDocument/2006/math";
const MAX_XML_BYTES = 10 * 1024 * 1024;

function elements(node: Node): Element[] {
  return Array.from(node.childNodes).filter((child): child is Element => child.nodeType === 1);
}
function child(node: Element, name: string) {
  return elements(node).find((item) => item.localName === name);
}
function attribute(node: Element | undefined, name: string) {
  return node?.getAttributeNS(M, name) ?? "";
}
function mathChildren(node: Element) {
  return elements(node).map(math).join("");
}
function mathPart(node: Element, name: string) {
  const found = child(node, name);
  return found ? math(found) : "";
}
function delimiter(value: string) {
  if (!value) return ".";
  if (value === "{" || value === "}") return `\\${value}`;
  return value;
}

/** Convert native Office Math structures, keeping fractions and roots semantic. */
function math(node: Element): string {
  const name = node.localName;
  if (name?.endsWith("Pr")) return "";
  if (name === "r") {
    const text = child(node, "t")?.textContent ?? "";
    const props = child(node, "rPr");
    if ((props && child(props, "nor")) || /[À-ÖØ-öø-ÿĂăĐđĨĩŨũƠơƯưẠ-ỹ]/u.test(text))
      return `\\text{${text.replace(/([{}%#$&_])/g, "\\$1")}}`;
  }
  if (name === "t")
    return (node.textContent ?? "")
      .replace(/≠/g, "\\ne ")
      .replace(/≤/g, "\\le ")
      .replace(/≥/g, "\\ge ")
      .replace(/⋅/g, "\\cdot ")
      .replace(/∘/g, "\\circ ")
      .replace(/⊥/g, "\\perp ")
      .replace(/∈/g, "\\in ")
      .replace(/π/g, "\\pi ")
      .replace(/≈/g, "\\approx ")
      .replace(/△/g, "\\triangle ")
      .replace(/[\u2009\u202f]/g, "\\,")
      .replace(/⇒/g, "\\Rightarrow ")
      .replace(/⇔/g, "\\Leftrightarrow ")
      .replace(/−/g, "-")
      .replace(/%/g, "\\%")
      .replace(/#/g, "\\#");
  if (name === "f") return `\\dfrac{${mathPart(node, "num")}}{${mathPart(node, "den")}}`;
  if (name === "rad") {
    const degree = mathPart(node, "deg");
    return `\\sqrt${degree ? `[${degree}]` : ""}{${mathPart(node, "e")}}`;
  }
  if (name === "sSup") return `{${mathPart(node, "e")}}^{${mathPart(node, "sup")}}`;
  if (name === "sSub") return `{${mathPart(node, "e")}}_{${mathPart(node, "sub")}}`;
  if (name === "sSubSup")
    return `{${mathPart(node, "e")}}_{${mathPart(node, "sub")}}^{${mathPart(node, "sup")}}`;
  if (name === "acc") return `\\widehat{${mathPart(node, "e")}}`;
  if (name === "bar") return `\\overline{${mathPart(node, "e")}}`;
  if (name === "d") {
    const props = child(node, "dPr");
    const begin = props ? child(props, "begChr") : undefined;
    const end = props ? child(props, "endChr") : undefined;
    return `\\left${delimiter(begin ? attribute(begin, "val") : "(")}${elements(node)
      .filter((item) => item.localName === "e")
      .map(math)
      .join("\\mid ")}\\right${delimiter(end ? attribute(end, "val") : ")")}`;
  }
  if (name === "eqArr")
    return `\\begin{gathered}${elements(node)
      .filter((item) => item.localName === "e")
      .map(math)
      .join("\\\\")}\\end{gathered}`;
  if (name === "m")
    return `\\begin{matrix}${elements(node)
      .filter((item) => item.localName === "mr")
      .map((row) =>
        elements(row)
          .filter((item) => item.localName === "e")
          .map(math)
          .join("&"),
      )
      .join("\\\\")}\\end{matrix}`;
  if (name === "func") {
    const fn = mathPart(node, "fName");
    return `${/^(sin|cos|tan|cot|log|ln)$/.test(fn) ? `\\${fn}` : `\\operatorname{${fn}}`} ${mathPart(node, "e")}`;
  }
  return mathChildren(node);
}

export const UNREADABLE_FORMULA = "[CÔNG THỨC CẦN BỔ SUNG]";
export const UNREADABLE_IMAGE = "[HÌNH MINH HỌA CẦN KIỂM TRA]";

function prose(node: Element): string {
  if (node.namespaceURI === M && node.localName === "oMath") return `$${math(node)}$`;
  if (node.namespaceURI === W) {
    if (node.localName === "t") return node.textContent ?? "";
    if (node.localName === "tab") return "\t";
    if (node.localName === "br") return "\n";
    if (node.localName === "object") return UNREADABLE_FORMULA;
    if (node.localName === "drawing" || node.localName === "pict") return UNREADABLE_IMAGE;
    if (node.localName === "del") return ""; // Deleted tracked changes are not part of the exam.
  }
  return elements(node).map(prose).join("");
}

export function readDocx(bytes: Uint8Array): DocumentBlock[] {
  let xml: Uint8Array | undefined;
  try {
    xml = unzipSync(bytes, {
      filter: (entry) => entry.name === "word/document.xml" && entry.originalSize <= MAX_XML_BYTES,
    })["word/document.xml"];
  } catch {
    throw new Error("Không đọc được file Word. Vui lòng dùng file .docx hợp lệ.");
  }
  if (!xml || xml.byteLength > MAX_XML_BYTES)
    throw new Error("File Word thiếu nội dung hoặc nội dung quá lớn.");
  const source = strFromU8(xml);
  if (/<!DOCTYPE|<!ENTITY/i.test(source))
    throw new Error("File Word chứa khai báo XML không được hỗ trợ.");
  const document = new DOMParser({
    onError: (level) => {
      if (level !== "warning") throw new Error("Nội dung XML của Word không hợp lệ.");
    },
  }).parseFromString(source, "application/xml");
  const body = document.getElementsByTagNameNS(W, "body")[0];
  if (!body) throw new Error("Không tìm thấy nội dung đề trong file Word.");
  return elements(body).flatMap((node): DocumentBlock[] => {
    if (node.localName === "p") return [{ kind: "paragraph", text: prose(node).trim() }];
    if (node.localName === "tbl")
      return [
        {
          kind: "table",
          rows: elements(node)
            .filter((item) => item.localName === "tr")
            .map((row) =>
              elements(row)
                .filter((item) => item.localName === "tc")
                .map((cell) => elements(cell).map(prose).join("\n").trim()),
            ),
        },
      ];
    return [];
  });
}
