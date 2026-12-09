import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { canvasToBlob, createCanvas, drawContain, loadImageFile } from "./image";
import { fileBaseName, formatBytes } from "./utils";

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import("pdfjs-dist");
      const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
        .default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

const pdfTasks = new WeakMap<PDFDocumentProxy, { destroy(): Promise<void> }>();

async function closePdf(pdf: PDFDocumentProxy) {
  const task = pdfTasks.get(pdf);
  pdfTasks.delete(pdf);
  await pdf.cleanup();
  await task?.destroy();
}

export async function loadPdf(file: File): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data: bytes });
  const pdf = await task.promise;
  pdfTasks.set(pdf, task);
  return pdf;
}

async function renderPage(
  page: PDFPageProxy,
  scale: number,
  background = "#ffffff",
) {
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(viewport.width, viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({
    canvas,
    canvasContext: context,
    viewport,
  }).promise;
  return { canvas, viewport };
}

export async function getPdfInfo(file: File) {
  const pdf = await loadPdf(file);
  try {
    const firstPage = await pdf.getPage(1);
    const viewport = firstPage.getViewport({ scale: 1 });
    return {
      pages: pdf.numPages,
      width: Math.round(viewport.width),
      height: Math.round(viewport.height),
    };
  } finally {
    await closePdf(pdf);
  }
}

export async function pdfToImages(
  file: File,
  format: "png" | "jpeg",
  scale = 1.5,
  onProgress?: (done: number, total: number) => void,
) {
  const pdf = await loadPdf(file);
  const total = pdf.numPages;
  const results: Array<{
    name: string;
    blob: Blob;
    width: number;
    height: number;
    page: number;
  }> = [];
  try {
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const { canvas } = await renderPage(page, scale);
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const blob = await canvasToBlob(canvas, mime, 0.92);
      results.push({
        name: `${fileBaseName(file.name)}-page-${String(pageNumber).padStart(2, "0")}.${format === "png" ? "png" : "jpg"}`,
        blob,
        width: canvas.width,
        height: canvas.height,
        page: pageNumber,
      });
      page.cleanup();
      onProgress?.(pageNumber, total);
    }
    return results;
  } finally {
    await closePdf(pdf);
  }
}

export async function compressPdf(
  file: File,
  quality: number,
  scale: number,
  onProgress?: (done: number, total: number) => void,
) {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await loadPdf(file);
  const output = await PDFDocument.create();
  const total = pdf.numPages;
  try {
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const { canvas, viewport } = await renderPage(page, scale);
      const blob = await canvasToBlob(canvas, "image/jpeg", quality);
      const image = await output.embedJpg(await blob.arrayBuffer());
      const pdfPage = output.addPage([viewport.width, viewport.height]);
      pdfPage.drawImage(image, {
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.height,
      });
      page.cleanup();
      onProgress?.(pageNumber, total);
    }
    const bytes = await output.save();
    return {
      blob: new Blob([bytes as BlobPart], { type: "application/pdf" }),
      pages: total,
    };
  } finally {
    await closePdf(pdf);
  }
}

export async function mergePdfs(files: File[]) {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  const bytes = await merged.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export function parsePageRanges(input: string, totalPages: number) {
  const ranges: number[][] = [];
  const chunks = input
    .split(",")
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  if (chunks.length === 0) {
    return Array.from({ length: totalPages }, (_, index) => [index]);
  }
  for (const chunk of chunks) {
    if (/^\d+$/.test(chunk)) {
      const page = Number(chunk);
      if (page >= 1 && page <= totalPages) ranges.push([page - 1]);
      continue;
    }
    const match = chunk.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!match) {
      throw new Error(
        `"${chunk}" is not a valid page range. Use formats like 1-3 or 2,5,8.`,
      );
    }
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (start < 1 || end > totalPages || start > end) {
      throw new Error(
        `"${chunk}" is outside this PDF's ${totalPages} page${totalPages === 1 ? "" : "s"}.`,
      );
    }
    ranges.push(Array.from({ length: end - start + 1 }, (_, index) => start - 1 + index));
  }
  return ranges;
}

export async function splitPdf(
  file: File,
  ranges: number[][],
  separateFiles: boolean,
  onProgress?: (done: number, total: number) => void,
) {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const results: Array<{ name: string; blob: Blob }> = [];
  if (separateFiles) {
    let pageIndex = 0;
    for (const range of ranges) {
      for (const index of range) {
        const output = await PDFDocument.create();
        const [page] = await output.copyPages(source, [index]);
        output.addPage(page);
        const saved = await output.save();
        results.push({
          name: `${fileBaseName(file.name)}-page-${String(index + 1).padStart(2, "0")}.pdf`,
          blob: new Blob([saved as BlobPart], { type: "application/pdf" }),
        });
        pageIndex += 1;
        onProgress?.(pageIndex, ranges.reduce((sum, current) => sum + current.length, 0));
      }
    }
  } else {
    const output = await PDFDocument.create();
    const unique = [...new Set(ranges.flat())];
    const pages = await output.copyPages(source, unique);
    pages.forEach((page) => output.addPage(page));
    const saved = await output.save();
    results.push({
      name: `${fileBaseName(file.name)}-extracted.pdf`,
      blob: new Blob([saved as BlobPart], { type: "application/pdf" }),
    });
    onProgress?.(1, 1);
  }
  return results;
}

export async function imageToPdf(
  files: File[],
  options: {
    pageSize: "a4" | "letter" | "fit";
    orientation: "auto" | "portrait" | "landscape";
    margin: number;
  },
  onProgress?: (done: number, total: number) => void,
) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const sizes = {
    a4: [595.28, 841.89] as [number, number],
    letter: [612, 792] as [number, number],
  };
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const loaded = await loadImageFile(file);
    // Normalize every input to a PNG/JPEG the PDF engine can embed.
    const canvas = createCanvas(loaded.width, loaded.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not supported in this browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(loaded.element, 0, 0);
    const pngBlob = await canvasToBlob(canvas, "image/png");
    const image = await doc.embedPng(await pngBlob.arrayBuffer());

    let pageWidth: number;
    let pageHeight: number;
    if (options.pageSize === "fit") {
      pageWidth = loaded.width;
      pageHeight = loaded.height;
    } else {
      const [baseWidth, baseHeight] = sizes[options.pageSize];
      const isLandscape =
        options.orientation === "landscape" ||
        (options.orientation === "auto" && loaded.width > loaded.height);
      pageWidth = isLandscape ? baseHeight : baseWidth;
      pageHeight = isLandscape ? baseWidth : baseHeight;
    }

    const page = doc.addPage([pageWidth, pageHeight]);
    const margin = options.pageSize === "fit" ? 0 : options.margin;
    const availableWidth = Math.max(1, pageWidth - margin * 2);
    const availableHeight = Math.max(1, pageHeight - margin * 2);
    const scale = Math.min(
      availableWidth / image.width,
      availableHeight / image.height,
    );
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    page.drawImage(image, {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
    onProgress?.(index + 1, files.length);
  }
  const bytes = await doc.save();
  return {
    blob: new Blob([bytes as BlobPart], { type: "application/pdf" }),
    pages: files.length,
  };
}

function linesFromTextItems(items: Array<{ str?: string; transform?: number[] }>) {
  const positioned: Array<{ x: number; y: number; text: string }> = [];
  for (const item of items) {
    if (!item.str || !item.transform) continue;
    positioned.push({
      x: item.transform[4],
      y: item.transform[5],
      text: item.str,
    });
  }
  positioned.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: string[] = [];
  let currentY: number | null = null;
  let currentLine = "";
  for (const item of positioned) {
    if (currentY === null || Math.abs(item.y - currentY) < 3) {
      currentLine += `${currentLine ? " " : ""}${item.text}`;
      currentY = currentY ?? item.y;
    } else {
      lines.push(currentLine.trim());
      currentLine = item.text;
      currentY = item.y;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines;
}

export async function pdfToDocx(
  file: File,
  onProgress?: (done: number, total: number) => void,
) {
  const [{ Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak }, pdf] =
    await Promise.all([import("docx"), loadPdf(file)]);
  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      text: fileBaseName(file.name),
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 260 },
    }),
  ];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines = linesFromTextItems(
        content.items as Array<{ str?: string; transform?: number[] }>,
      );
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Page ${pageNumber}`,
              color: "777777",
              size: 18,
            }),
          ],
          spacing: { before: 160, after: 100 },
        }),
      );
      if (lines.length === 0) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "[This page appears to contain no selectable text.]",
                italics: true,
                color: "999999",
              }),
            ],
          }),
        );
      } else {
        lines.forEach((line) => {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: line, size: 22 })],
              spacing: { after: 90 },
            }),
          );
        });
      }
      if (pageNumber < pdf.numPages) {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      }
      page.cleanup();
      onProgress?.(pageNumber, pdf.numPages);
    }
    const document = new Document({
      creator: "NKfyKit",
      title: fileBaseName(file.name),
      sections: [
        {
          properties: {},
          children,
        },
      ],
    });
    const blob = await Packer.toBlob(document);
    return blob;
  } finally {
    await closePdf(pdf);
  }
}

export async function docxToPdf(file: File) {
  const [{ default: mammoth }, { jsPDF }] = await Promise.all([
    import("mammoth"),
    import("jspdf"),
  ]);
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const text = result.value.trim();
  if (!text) {
    throw new Error("No readable text was found in this Word document.");
  }
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const maxWidth = pageWidth - margin * 2;
  const lineHeight = 17;
  let y = margin;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const paragraphs = text.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean);
  paragraphs.forEach((paragraph) => {
    const lines = doc.splitTextToSize(paragraph, maxWidth) as string[];
    lines.forEach((line) => {
      if (y + lineHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight;
    });
    y += 8;
  });
  return doc.output("blob");
}

export async function txtToPdf(
  text: string,
  options: {
    pageSize: "a4" | "letter";
    fontSize: number;
    margin: number;
    lineNumbers: boolean;
  },
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: options.pageSize });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = options.margin;
  const maxWidth = pageWidth - margin * 2;
  const lineHeight = options.fontSize * 1.55;
  let y = margin;
  let pageNumber = 1;
  let lineNumber = 1;

  const addFooter = () => {
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(String(pageNumber), pageWidth / 2, pageHeight - 24, {
      align: "center",
    });
    doc.setTextColor(20);
    doc.setFontSize(options.fontSize);
  };

  doc.setFont("courier", "normal");
  doc.setFontSize(options.fontSize);
  const lines = text.split(/\r?\n/);
  lines.forEach((line) => {
    const chunkLines = doc.splitTextToSize(line || " ", maxWidth) as string[];
    chunkLines.forEach((chunk, index) => {
      if (y + lineHeight > pageHeight - margin - 20) {
        addFooter();
        doc.addPage();
        pageNumber += 1;
        y = margin;
      }
      const prefix =
        options.lineNumbers && index === 0
          ? `${String(lineNumber).padStart(3, "0")}  `
          : options.lineNumbers
            ? "     "
            : "";
      doc.text(`${prefix}${chunk}`, margin, y);
      y += lineHeight;
    });
    lineNumber += 1;
  });
  addFooter();
  return doc.output("blob");
}

export function pdfSummary(blob: Blob) {
  return formatBytes(blob.size);
}
