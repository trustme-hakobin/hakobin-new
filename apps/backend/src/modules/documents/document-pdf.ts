import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CompanySettings, Document } from "../../../../../shared/api-contract";
import { buildDocumentPresentation } from "./document-presentation";

const generatedDocumentsRoot = path.resolve(process.cwd(), "storage/generated-documents");
const pdfLineHeight = 18;
const pdfMaxCharsPerLine = 34;

function wrapText(value: string, maxChars = pdfMaxCharsPerLine) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return ["-"];
  }

  const lines: string[] = [];
  let current = "";
  for (const character of normalized) {
    if (current.length >= maxChars) {
      lines.push(current);
      current = "";
    }
    current += character;
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function encodePdfText(value: string) {
  const bytes: number[] = [];
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0x20;
    const normalizedCodePoint = codePoint > 0xffff ? 0x25a1 : codePoint;
    bytes.push((normalizedCodePoint >> 8) & 0xff, normalizedCodePoint & 0xff);
  }
  return Buffer.from(bytes).toString("hex").toUpperCase();
}

function buildPdfText(lines: string[]) {
  const commands = ["BT", "/F1 11 Tf", `${pdfLineHeight} TL`, "1 0 0 1 48 794 Tm"];
  lines.forEach((line, index) => {
    if (index > 0) {
      commands.push("T*");
    }
    commands.push(`<${encodePdfText(line)}> Tj`);
  });
  commands.push("ET");
  return `${commands.join("\n")}\n`;
}

function buildPdfBuffer(lines: string[]) {
  const stream = buildPdfText(lines);
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}endstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type0 /BaseFont /HeiseiKakuGo-W5 /Encoding /UniJIS-UCS2-H /DescendantFonts [6 0 R] >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /CIDFontType0 /BaseFont /HeiseiKakuGo-W5 /CIDSystemInfo << /Registry (Adobe) /Ordering (Japan1) /Supplement 2 >> /FontDescriptor 7 0 R /DW 1000 >>\nendobj\n",
    "7 0 obj\n<< /Type /FontDescriptor /FontName /HeiseiKakuGo-W5 /Flags 6 /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 718 /StemV 80 >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += object;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

function buildPdfLines(document: Document, companySettings: CompanySettings) {
  const fileName = document.fileName.toLowerCase().endsWith(".pdf") ? document.fileName : `${document.fileName}.pdf`;
  const presentation = buildDocumentPresentation(companySettings, document);

  const lines: string[] = [
    companySettings.companyName,
    presentation.typeLabel,
    document.title,
    `文書ID: ${document.documentId}`,
    ...presentation.metaCards.flatMap((item) => wrapText(`${item.label}: ${item.value}`)),
    `ファイル名: ${fileName}`,
  ];

  if (presentation.summaryLabel && presentation.summaryValue) {
    lines.push(`${presentation.summaryLabel}: ${presentation.summaryValue}`);
  }

  lines.push("");
  lines.push(...wrapText(presentation.headerNote));
  lines.push("");
  lines.push(...wrapText(presentation.intro));
  lines.push("");

  presentation.sections.forEach((section) => {
    lines.push(`【${section.title}】`);
    section.rows.forEach((row) => {
      lines.push(...wrapText(`${row.label}: ${row.value}`));
    });
    lines.push("");
  });

  if (document.note) {
    lines.push("【備考】");
    lines.push(...wrapText(document.note));
    lines.push("");
  }

  lines.push("【確認案内】");
  lines.push(...wrapText(presentation.closingNote));
  lines.push("");

  if (presentation.reviewCallout.length > 0 && presentation.reviewCalloutTitle) {
    lines.push(`【${presentation.reviewCalloutTitle}】`);
    presentation.reviewCallout.forEach((item) => {
      lines.push(...wrapText(`${item.label}: ${item.value}`));
    });
    lines.push("");
  }

  lines.push("【署名欄】");
  presentation.signatures.forEach((signature) => {
    lines.push(...wrapText(`${signature.label}: ${signature.name}`));
    lines.push(...wrapText(`${signature.dateLabel}: __________________`));
    lines.push(...wrapText(signature.note));
    lines.push("");
  });

  return lines;
}

export function generateDocumentPdfBuffer(document: Document, companySettings: CompanySettings) {
  const fileName = document.fileName.toLowerCase().endsWith(".pdf") ? document.fileName : `${document.fileName}.pdf`;
  const lines = buildPdfLines(document, companySettings);
  return {
    fileName,
    buffer: buildPdfBuffer(lines),
  };
}

export function generatedDocumentDownloadPath(documentId: string) {
  return `/api/v1/documents/${documentId}/file`;
}

export async function generateDocumentPdfFile(document: Document, companySettings: CompanySettings) {
  await mkdir(generatedDocumentsRoot, { recursive: true });

  const outputPath = path.join(generatedDocumentsRoot, `${document.documentId}.pdf`);
  const generated = generateDocumentPdfBuffer(document, companySettings);
  await writeFile(outputPath, generated.buffer);

  return {
    fileName: generated.fileName,
    storagePath: outputPath,
    downloadUrl: generatedDocumentDownloadPath(document.documentId),
  };
}

export async function readGeneratedDocumentFile(storagePath: string) {
  const normalizedRoot = path.resolve(generatedDocumentsRoot);
  const normalizedPath = path.resolve(storagePath);
  if (!normalizedPath.startsWith(normalizedRoot)) {
    throw new Error("invalid document storage path");
  }

  return readFile(normalizedPath);
}
