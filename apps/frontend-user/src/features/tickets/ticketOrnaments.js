const WIDTH = 600;
const HEIGHT = 900;
export const TICKET_NOTCH_Y = 486;

export function drawRoyalOuterFrame(ctx, design, palette, cornerStyle) {
  const accent = palette.accent || '#b68940';
  const frameMode = design.frame || 'DOUBLE';
  if (frameMode === 'NONE') return;

  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = frameMode === 'ORNATE_KBACH' ? 1.65 : 1.25;
  ctx.globalAlpha = 0.56;
  ctx.beginPath();
  ctx.roundRect(14, 14, WIDTH - 28, HEIGHT - 28, 22);
  ctx.stroke();

  if (frameMode === 'DOUBLE' || frameMode === 'ORNATE_KBACH') {
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(21, 21, WIDTH - 42, HEIGHT - 42, 18);
    ctx.stroke();
  }

  if (frameMode === 'ORNATE_KBACH') {
    ctx.globalAlpha = 0.28;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.roundRect(27, 27, WIDTH - 54, HEIGHT - 54, 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  drawRoyalCornerOrnaments(ctx, cornerStyle, accent);
}

export function drawRoyalCornerOrnaments(ctx, style, accent) {
  if (!style || style === 'NONE') return;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.2;

  const corners = [
    [28, 28, 1, 1],
    [WIDTH - 28, 28, -1, 1],
    [28, HEIGHT - 28, 1, -1],
    [WIDTH - 28, HEIGHT - 28, -1, -1],
  ];

  for (const [x, y, sx, sy] of corners) {
    if (style === 'LOTUS') {
      ctx.beginPath();
      ctx.ellipse(x + 11 * sx, y + 18 * sy, 5, 12, sx * sy * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + 18 * sx, y + 11 * sy, 12, 5, sx * sy * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    } else if (style === 'DIAMOND') {
      ctx.beginPath();
      ctx.moveTo(x + 12 * sx, y);
      ctx.lineTo(x + 24 * sx, y + 12 * sy);
      ctx.lineTo(x + 12 * sx, y + 24 * sy);
      ctx.lineTo(x, y + 12 * sy);
      ctx.closePath();
      ctx.stroke();
    } else if (style === 'FLORAL_VINE') {
      ctx.beginPath();
      ctx.moveTo(x, y + 32 * sy);
      ctx.bezierCurveTo(x + 2 * sx, y + 10 * sy, x + 10 * sx, y + 2 * sy, x + 32 * sx, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 11 * sx, y + 11 * sy, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Refined minimalist Kbach L-flourish with pearl jewel accent
      ctx.beginPath();
      ctx.moveTo(x, y + 30 * sy);
      ctx.lineTo(x, y + 4 * sy);
      ctx.quadraticCurveTo(x, y, x + 4 * sx, y);
      ctx.lineTo(x + 30 * sx, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + 9 * sx, y + 9 * sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRoyalQrBrackets(ctx, qrX, qrY, qrBoxSize, accent) {
  const offset = 6;
  const arm = 22;
  const radius = 8;
  const x0 = qrX - offset;
  const y0 = qrY - offset;
  const x1 = qrX + qrBoxSize + offset;
  const y1 = qrY + qrBoxSize + offset;

  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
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

export function drawRoyalMonogramHeader(ctx, paperColor, accent, primaryInk, x, y, width, height) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 18);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + width, y + height);
  grad.addColorStop(0, '#f4ebd9');
  grad.addColorStop(0.5, '#fbf6eb');
  grad.addColorStop(1, '#eee0c8');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, width, height);

  // Delicate radial silk halo
  const halo = ctx.createRadialGradient(WIDTH / 2, y + height * 0.45, 8, WIDTH / 2, y + height * 0.45, 190);
  halo.addColorStop(0, 'rgba(182, 137, 64, 0.20)');
  halo.addColorStop(1, 'rgba(182, 137, 64, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, width, height);

  // Double concentric emblem ring
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(WIDTH / 2, y + height * 0.46, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(WIDTH / 2, y + height * 0.46, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Left/right ornamental wing hairlines
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.moveTo(x + 56, y + height * 0.46);
  ctx.lineTo(WIDTH / 2 - 74, y + height * 0.46);
  ctx.moveTo(WIDTH / 2 + 74, y + height * 0.46);
  ctx.lineTo(x + width - 56, y + height * 0.46);
  ctx.stroke();

  // Khmer letter monogram "គ"
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = primaryInk || accent;
  ctx.font = '32px "Ticket Moul", "Noto Serif Khmer", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('គ', WIDTH / 2, y + height * 0.46);

  // Smooth fade into paper bottom
  ctx.globalAlpha = 1;
  const fade = ctx.createLinearGradient(0, y + height - 64, 0, y + height);
  fade.addColorStop(0, 'rgba(255, 252, 247, 0)');
  fade.addColorStop(1, paperColor);
  ctx.fillStyle = fade;
  ctx.fillRect(x, y + height - 64, width, 64);

  ctx.restore();
}
