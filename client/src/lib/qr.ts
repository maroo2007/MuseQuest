import QRCode from 'qrcode';

/** The address a printed artifact QR code opens: the Scan page of this same site. */
export function scanUrl(artifactId: string, origin = window.location.origin): string {
  return `${origin}/scan/${artifactId}`;
}

const SIZE = 1000; // px: sharp when printed at about 8 cm
const PAD = 60;
const QUIET = 4; // modules of white around the code, as the QR standard asks
const TITLE_FONT = "'Bricolage Grotesque Variable', 'Bricolage Grotesque', 'Segoe UI', sans-serif";
const BODY_FONT = "'Atkinson Hyperlegible Next', 'Segoe UI', system-ui, sans-serif";

/** Splits text into at most `max` lines that each fit `width`; the last line ends in … if cut. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= width || !line) line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  kept[max - 1] = `${last.trimEnd()}…`;
  return kept;
}

/**
 * Draws a printable label: the QR code (error correction M, 4-module quiet zone) with the
 * artifact's name underneath and a short instruction. Returns false if the browser has no
 * 2D canvas (the tests' jsdom, for example).
 */
export async function drawArtifactQr(canvas: HTMLCanvasElement, url: string, name: string): Promise<boolean> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  await document.fonts?.load(`700 64px ${TITLE_FONT}`).catch(() => undefined);

  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const cell = Math.floor((SIZE - 2 * PAD) / (count + 2 * QUIET));
  const qrPx = cell * (count + 2 * QUIET);
  const left = Math.round((SIZE - qrPx) / 2);

  let fontPx = 64;
  ctx.font = `700 ${fontPx}px ${TITLE_FONT}`;
  let lines = wrap(ctx, name, SIZE - 2 * PAD, 2);
  while (fontPx > 40 && lines.some((l) => ctx.measureText(l).width > SIZE - 2 * PAD)) {
    fontPx -= 4;
    ctx.font = `700 ${fontPx}px ${TITLE_FONT}`;
    lines = wrap(ctx, name, SIZE - 2 * PAD, 2);
  }
  const lineH = Math.round(fontPx * 1.2);
  const textTop = PAD + qrPx;
  const height = textTop + lines.length * lineH + 30 + 34 + PAD;

  canvas.width = SIZE;
  canvas.height = height;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, height);

  ctx.fillStyle = '#000000';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.modules.get(r, c)) ctx.fillRect(left + (c + QUIET) * cell, PAD + (r + QUIET) * cell, cell, cell);
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1f1a17';
  ctx.font = `700 ${fontPx}px ${TITLE_FONT}`;
  lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, textTop + i * lineH));
  ctx.fillStyle = '#5c534d';
  ctx.font = `400 30px ${BODY_FONT}`;
  ctx.fillText('Scan with your phone camera to open the riddle · MuseQuest', SIZE / 2, textTop + lines.length * lineH + 30);
  return true;
}
