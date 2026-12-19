export const REF_TICKET_WIDTH = 391;
export const REF_TICKET_HEIGHT = 672;
export const REF_NOTCH_Y = 310;
export const REF_NOTCH_RADIUS = 10;
export const REF_CORNER_RADIUS = 20;

/**
 * Traces the continuous admission-ticket silhouette path with rounded outer corners
 * and smooth inward semicircular notches at notchY on left and right edges.
 * Used identically for Canvas clipping AND continuous border stroke rendering.
 */
export function traceTicketSilhouettePath(
  ctx,
  {
    inset = 0,
    width = REF_TICKET_WIDTH,
    height = REF_TICKET_HEIGHT,
    radius = REF_CORNER_RADIUS,
    notchY = REF_NOTCH_Y,
    notchRadius = REF_NOTCH_RADIUS,
  } = {}
) {
  const x0 = inset;
  const y0 = inset;
  const x1 = width - inset;
  const y1 = height - inset;
  const r = Math.max(4, radius - inset);
  const nr = notchRadius;

  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.lineTo(x1 - r, y0);
  ctx.arcTo(x1, y0, x1, y0 + r, r);
  ctx.lineTo(x1, notchY - nr);
  // Inward semicircle on right edge (sweeps clockwise into card interior)
  ctx.arc(x1, notchY, nr, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x1, y1 - r);
  ctx.arcTo(x1, y1, x1 - r, y1, r);
  ctx.lineTo(x0 + r, y1);
  ctx.arcTo(x0, y1, x0, y1 - r, r);
  ctx.lineTo(x0, notchY + nr);
  // Inward semicircle on left edge (sweeps clockwise into card interior)
  ctx.arc(x0, notchY, nr, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x0, y0 + r);
  ctx.arcTo(x0, y0, x0 + r, y0, r);
  ctx.closePath();
}

export function drawReferenceQrBrackets(ctx, frameX, frameY, frameSize, accentColor = '#B88D53') {
  const arm = 24;
  const radius = 5;
  const x0 = frameX;
  const y0 = frameY;
  const x1 = frameX + frameSize;
  const y1 = frameY + frameSize;

  ctx.save();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x0, y0 + arm);
  ctx.lineTo(x0, y0 + radius);
  ctx.quadraticCurveTo(x0, y0, x0 + radius, y0);
  ctx.lineTo(x0 + arm, y0);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(x1 - arm, y0);
  ctx.lineTo(x1 - radius, y0);
  ctx.quadraticCurveTo(x1, y0, x1, y0 + radius);
  ctx.lineTo(x1, y0 + arm);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x0, y1 - arm);
  ctx.lineTo(x0, y1 - radius);
  ctx.quadraticCurveTo(x0, y1, x0 + radius, y1);
  ctx.lineTo(x0 + arm, y1);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x1 - arm, y1);
  ctx.lineTo(x1 - radius, y1);
  ctx.quadraticCurveTo(x1, y1, x1, y1 - radius);
  ctx.lineTo(x1, y1 - arm);
  ctx.stroke();

  ctx.restore();
}

export function drawReferenceHeaderFallback(ctx, paperColor, accentColor, x, y, width, height) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, [18, 18, 0, 0]);
  ctx.clip();

  const baseGrad = ctx.createLinearGradient(0, y, 0, y + height);
  baseGrad.addColorStop(0, '#F6EBDC');
  baseGrad.addColorStop(0.55, '#FAF3E8');
  baseGrad.addColorStop(1, paperColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(x, y, width, height);

  const halo = ctx.createRadialGradient(width / 2, y + height * 0.44, 6, width / 2, y + height * 0.44, 155);
  halo.addColorStop(0, 'rgba(196, 154, 96, 0.16)');
  halo.addColorStop(1, 'rgba(196, 154, 96, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, width, height);

  // Subtle single minimalist gold seal ring matching restrained editorial look
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height * 0.44, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#9D7B4A';
  ctx.font = '24px "Ticket Moul", "Noto Serif Khmer", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('គ', x + width / 2, y + height * 0.45);

  const fade = ctx.createLinearGradient(0, y + height - 74, 0, y + height);
  fade.addColorStop(0, 'rgba(255, 255, 255, 0)');
  fade.addColorStop(1, paperColor);
  ctx.globalAlpha = 1;
  ctx.fillStyle = fade;
  ctx.fillRect(x, y + height - 74, width, 74);

  ctx.restore();
}
