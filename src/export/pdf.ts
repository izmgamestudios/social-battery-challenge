// src/export/pdf.ts
// Dependency-free PDF: each page is drawn on a canvas with the browser's own
// fonts (so Turkish characters always render) and embedded as a JPEG.
import type { Report } from './report';

export interface PdfPageImage {
  jpeg: Uint8Array;
  widthPx: number;
  heightPx: number;
}

const A4 = { w: 595.28, h: 841.89 };

/** Builds a PDF where each page is one full-page JPEG. */
export const buildPdfFromJpegs = (pages: readonly PdfPageImage[]): Uint8Array => {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: Uint8Array | string) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: () => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body();
    push('\nendobj\n');
  };

  push('%PDF-1.4\n%âãÏÓ\n');
  const pageIds = pages.map((_, i) => 3 + i * 3);
  object(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () => push(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`));

  pages.forEach((page, i) => {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const content = `q ${A4.w} 0 0 ${A4.h} 0 0 cm /Im${i} Do Q`;
    object(pageId, () =>
      push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      ),
    );
    object(contentId, () => {
      push(`<< /Length ${content.length} >>\nstream\n`);
      push(content);
      push('\nendstream');
    });
    object(imageId, () => {
      push(
        `<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      );
      push(page.jpeg);
      push('\nendstream');
    });
  });

  const total = 3 + pages.length * 3;
  const xref = length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let id = 1; id < total; id += 1) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
};

const PX_W = 1240; // A4 at 150 dpi
const PX_H = 1754;
const MARGIN = 90;

/** Renders the report onto A4-sized canvases and returns them as JPEG pages. Browser only. */
export const renderReportPages = async (report: Report): Promise<PdfPageImage[]> => {
  const pages: PdfPageImage[] = [];
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let y = 0;
  const font = (weight: number, size: number) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  const flush = async () => {
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPEG export failed'))), 'image/jpeg', 0.88),
    );
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), widthPx: PX_W, heightPx: PX_H });
  };
  const newPage = () => {
    canvas = document.createElement('canvas');
    canvas.width = PX_W;
    canvas.height = PX_H;
    const c = canvas.getContext('2d');
    if (!c) throw new Error('Canvas unavailable');
    ctx = c;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PX_W, PX_H);
    ctx.textBaseline = 'alphabetic';
    y = MARGIN;
  };
  const ensure = async (needed: number) => {
    if (y + needed > PX_H - MARGIN) {
      await flush();
      newPage();
    }
  };
  const line = async (text: string, opts: { size?: number; weight?: number; color?: string; x?: number; gap?: number } = {}) => {
    const size = opts.size ?? 22;
    await ensure(size * 1.5);
    ctx.font = font(opts.weight ?? 400, size);
    ctx.fillStyle = opts.color ?? '#0f172a';
    const maxW = PX_W - MARGIN - (opts.x ?? MARGIN);
    let t = text;
    while (ctx.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -2) + '…';
    ctx.fillText(t, opts.x ?? MARGIN, y + size);
    y += size * 1.45 + (opts.gap ?? 0);
  };
  const row = async (cells: ReadonlyArray<string | number>, widths: readonly number[], bold = false) => {
    await ensure(34);
    ctx.font = font(bold ? 700 : 400, 19);
    ctx.fillStyle = '#0f172a';
    let x = MARGIN;
    cells.forEach((cell, i) => {
      const w = widths[i] ?? 100;
      let t = String(cell);
      while (ctx.measureText(t).width > w - 12 && t.length > 1) t = t.slice(0, -2) + '…';
      ctx.fillText(t, x, y + 22);
      x += w;
    });
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(MARGIN, y + 32);
    ctx.lineTo(PX_W - MARGIN, y + 32);
    ctx.stroke();
    y += 36;
  };

  newPage();
  await line(report.title, { size: 40, weight: 700 });
  await line(report.generatedAt, { size: 18, color: '#64748b', gap: 20 });
  await line(report.summaryTitle, { size: 28, weight: 700, gap: 6 });
  for (const [k, v] of report.summary) await row([k, v], [520, 540]);
  y += 24;
  await line(report.checkinsTitle, { size: 28, weight: 700, gap: 6 });
  await row(report.checkinHeaders, [260, 200, 600], true);
  for (const c of report.checkins) await row(c, [260, 200, 600]);
  y += 24;
  await line(report.tasksTitle, { size: 28, weight: 700, gap: 6 });
  const tw = [150, 120, 480, 60, 110, 140, 0];
  await row(report.taskHeaders.slice(0, 6), tw, true);
  for (const r of report.tasks) await row([r.date, r.kind, r.task, r.level, r.type, r.status], tw);
  y += 24;
  await line(report.disclaimer, { size: 18, color: '#64748b' });
  await flush();
  return pages;
};

export const toPdf = async (report: Report): Promise<Uint8Array> => buildPdfFromJpegs(await renderReportPages(report));
