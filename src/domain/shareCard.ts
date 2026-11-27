// src/domain/shareCard.ts

export interface ShareCardContent {
  title: string;
  headline: string;
  levelLabel: string;
  hashtag: string;
  battery: number;
  color: string;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

/** Greedy word wrap for canvas text. */
const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
};

/** Draws a 9:16 story card (Reels / Shorts / Stories size). */
export const drawShareCard = (canvas: HTMLCanvasElement, content: ShareCardContent): void => {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const font = (weight: number, size: number) =>
    `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = font(700, 60);
  ctx.fillText(content.title, CARD_WIDTH / 2, 220);

  // Battery body
  const bw = 420;
  const bh = 760;
  const bx = (CARD_WIDTH - bw) / 2;
  const by = 380;
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 48);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(CARD_WIDTH / 2 - 90, by - 56, 180, 48, 16);
  ctx.fill();

  // Fill level
  const pad = 28;
  const innerH = bh - pad * 2;
  const fillH = Math.max(0, Math.min(1, content.battery / 100)) * innerH;
  ctx.fillStyle = content.color;
  ctx.beginPath();
  ctx.roundRect(bx + pad, by + pad + (innerH - fillH), bw - pad * 2, fillH, 24);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 150);
  ctx.fillText(`${Math.round(content.battery)}`, CARD_WIDTH / 2, by + bh + 210);

  ctx.font = font(600, 56);
  ctx.fillStyle = content.color;
  ctx.fillText(content.levelLabel, CARD_WIDTH / 2, by + bh + 300);

  ctx.fillStyle = '#f8fafc';
  ctx.font = font(600, 58);
  wrapText(ctx, content.headline, CARD_WIDTH - 160).forEach((line, i) => {
    ctx.fillText(line, CARD_WIDTH / 2, by + bh + 430 + i * 76);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = font(600, 50);
  ctx.fillText(content.hashtag, CARD_WIDTH / 2, CARD_HEIGHT - 120);
};

export const canvasToPngBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
