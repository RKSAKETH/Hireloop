// A very small PDF writer, enough for the sample resumes: A4 pages with Helvetica text,
// or a page that is a single grayscale image (to imitate a scan).

import { deflateSync } from "node:zlib";

export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;

export type TextRun = {
  text: string;
  x: number;
  /** Distance from the top of the page, in points. */
  top: number;
  size?: number;
  bold?: boolean;
  /** 0 is black, 1 is white. */
  gray?: number;
};

type PdfObject = { dictionary: string; stream?: Buffer };

// Object 1 is the catalog and object 2 the page tree; the rest follow in order.
function assemble(objects: PdfObject[]): Buffer {
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1")];
  const offsets: number[] = [];
  let length = chunks[0]?.length ?? 0;

  const push = (chunk: Buffer) => {
    chunks.push(chunk);
    length += chunk.length;
  };

  objects.forEach((object, index) => {
    offsets.push(length);
    push(Buffer.from(`${index + 1} 0 obj\n${object.dictionary}\n`, "latin1"));
    if (object.stream) {
      push(Buffer.from("stream\n", "latin1"));
      push(object.stream);
      push(Buffer.from("\nendstream\n", "latin1"));
    }
    push(Buffer.from("endobj\n", "latin1"));
  });

  const xrefStart = length;
  const entries = offsets
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("");
  push(
    Buffer.from(
      `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}` +
        `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
      "latin1",
    ),
  );
  return Buffer.concat(chunks);
}

function escapeText(value: string): string {
  return value.replace(/[^\x20-\x7e]/g, "-").replace(/[\\()]/g, "\\$&");
}

function singlePage(resources: string, content: Buffer, extra: PdfObject[]): Buffer {
  return assemble([
    { dictionary: "<< /Type /Catalog /Pages 2 0 R >>" },
    { dictionary: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>" },
    {
      dictionary: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources ${resources} /Contents 4 0 R >>`,
    },
    { dictionary: `<< /Length ${content.length} >>`, stream: content },
    ...extra,
  ]);
}

export function textPdf(runs: TextRun[]): Buffer {
  const content = runs
    .map(({ text, x, top, size = 10, bold = false, gray = 0 }) => {
      const y = PAGE_HEIGHT - top;
      return `BT /${bold ? "F2" : "F1"} ${size} Tf ${gray} g ${x} ${y} Td (${escapeText(text)}) Tj ET`;
    })
    .join("\n");

  const font = (name: string) => ({
    dictionary: `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`,
  });
  return singlePage("<< /Font << /F1 5 0 R /F2 6 0 R >> >>", Buffer.from(content, "latin1"), [
    font("Helvetica"),
    font("Helvetica-Bold"),
  ]);
}

export function imagePdf(pixels: Uint8Array, width: number, height: number): Buffer {
  const data = deflateSync(pixels);
  const content = Buffer.from(`q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /Im0 Do Q`, "latin1");
  return singlePage("<< /XObject << /Im0 5 0 R >> >>", content, [
    {
      dictionary: `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${data.length} >>`,
      stream: data,
    },
  ]);
}
