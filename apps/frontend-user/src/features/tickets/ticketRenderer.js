import { resolveTicketPalette } from './ticketCatalog';

const WIDTH = 600;
const HEIGHT = 900;
let fonts;
const images = new Map();
const FONTS = {
  MOUL: 'Ticket Moul',
  KANTUMRUY: 'Ticket Khmer',
  CORMORANT: 'Ticket Cormorant',
  PREAHVIHEAR: 'Ticket Preahvihear',
  SIEMREAP: 'Ticket Siemreap',
};

const FONT_SOURCES = [
  ['Ticket Moul', '/fonts/silk-heritage/Moul-Regular.woff2'],
  ['Ticket Khmer', '/fonts/silk-heritage/KantumruyPro.woff2'],
  ['Ticket Cormorant', '/fonts/silk-heritage/CormorantGaramond.woff2'],
  ['Ticket Preahvihear', '/fonts/creative/preahvihear-khmer.woff2'],
  ['Ticket Siemreap', '/fonts/creative/siemreap-khmer.woff2'],
];

async function loadFonts() {
  fonts ||= Promise.all(
    FONT_SOURCES.map(async ([name, url]) => {
      const face = new FontFace(name, `url(${url})`);
      let timeout;
      try {
        await Promise.race([
          face.load(),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Ticket fonts could not load. Retry the preview.')), 15000);
          }),
        ]);
        document.fonts.add(face);
      } catch {
        // Optional font failure falls back cleanly to system Khmer font without crashing primary rendering
        if (['Ticket Moul', 'Ticket Khmer', 'Ticket Cormorant'].includes(name)) {
          throw new Error('Ticket fonts could not load. Retry the preview.');
        }
      } finally {
        clearTimeout(timeout);
      }
    })
  ).catch((error) => {
    fonts = null;
    throw error;
  });
  await fonts;
}

function image(url) {
  if (!url) return Promise.resolve(null);
  if (images.size > 24) images.delete(images.keys().next().value);
  if (!images.has(url)) {
    images.set(
      url,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        const timeout = setTimeout(() => img.onerror(), 15000);
        img.onload = () => {
          clearTimeout(timeout);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timeout);
          images.delete(url);
          reject(new Error('An image could not be loaded. Check its availability and retry.'));
        };
        img.src = url;
      })
    );
  }
  return images.get(url);
}

export function wrapTicketText(context, textValue, maxWidth) {
  const graphemes = Array.from(new Intl.Segmenter('km', { granularity: 'grapheme' }).segment(String(textValue || '')), (item) => item.segment);
  const lines = [];
  let line = '';
  for (const part of graphemes) {
    if (part === '\n' || (line && context.measureText(line + part).width > maxWidth)) {
      lines.push(line.trim());
      line = part === '\n' ? '' : part;
    } else {
      line += part;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function drawText(
  ctx,
  value,
  x,
  y,
  { size = 18, width = 480, maxLines = 3, lineHeight = 1.75, family = 'Ticket Khmer', color = '#33352f', align = 'center' } = {}
) {
  if (!value && value !== 0) return;
  let currentSize = size;
  let lines;
  do {
    ctx.font = `${currentSize}px "${family}", "Ticket Khmer", sans-serif`;
    lines = wrapTicketText(ctx, value, width);
    if (lines.length <= maxLines || currentSize <= 10) break;
    currentSize -= 1;
  } while (currentSize >= 10);
  if (lines.length > maxLines) {
    throw new Error('This text is too long for the ticket. Shorten the header, footer or event title.');
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * currentSize * lineHeight));
}

function crop(ctx, img, x, y, width, height, focusX = 50, focusY = 50, fit = 'COVER') {
  if (!img) return;
  const scale = (fit === 'CONTAIN' ? Math.min : Math.max)(width / img.width, height / img.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(
    img,
    x + ((width - img.width * scale) * Math.max(0, Math.min(100, focusX))) / 100,
    y + ((height - img.height * scale) * Math.max(0, Math.min(100, focusY))) / 100,
    img.width * scale,
    img.height * scale
  );
  ctx.restore();
}

function drawPattern(ctx, pattern, accent) {
  if (!pattern || pattern === 'NONE') return;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  if (pattern === 'SUBTLE_GRID') {
    ctx.globalAlpha = 0.06;
    ctx.lineWidth = 1;
    for (let x = 40; x < WIDTH - 40; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, HEIGHT - 40); ctx.stroke();
    }
    for (let y = 40; y < HEIGHT - 40; y += 40) {
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(WIDTH - 40, y); ctx.stroke();
    }
  } else if (pattern === 'KBACH_DIAMOND') {
    ctx.globalAlpha = 0.07;
    ctx.lineWidth = 1;
    for (let x = 48; x < WIDTH - 48; x += 56) {
      for (let y = 48; y < HEIGHT - 48; y += 56) {
        ctx.beginPath();
        ctx.moveTo(x, y - 14); ctx.lineTo(x + 14, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 14, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (pattern === 'SILK_STRIPE') {
    ctx.globalAlpha = 0.05;
    ctx.lineWidth = 1;
    for (let i = -HEIGHT; i < WIDTH + HEIGHT; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + HEIGHT * 0.45, HEIGHT); ctx.stroke();
    }
  } else if (pattern === 'CELESTIAL_STARS') {
    ctx.globalAlpha = 0.14;
    for (let x = 62; x < WIDTH - 50; x += 78) {
      for (let y = 55; y < HEIGHT - 60; y += 92) {
        const jx = x + ((y * 13) % 21);
        const jy = y + ((x * 7) % 19);
        ctx.beginPath(); ctx.arc(jx, jy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawCornerOrnaments(ctx, style, accent) {
  if (!style || style === 'NONE') return;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.25;
  for (const [x, y, sx, sy] of [[36, 36, 1, 1], [564, 36, -1, 1], [36, 864, 1, -1], [564, 864, -1, -1]]) {
    if (style === 'KBACH_CLASSIC') {
      ctx.beginPath(); ctx.moveTo(x, y + 40 * sy); ctx.lineTo(x, y); ctx.lineTo(x + 40 * sx, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 7 * sx, y + 31 * sy);
      ctx.bezierCurveTo(x + 8 * sx, y + 8 * sy, x + 8 * sx, y + 8 * sy, x + 31 * sx, y + 7 * sy); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 14 * sx, y + 14 * sy, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (style === 'LOTUS') {
      ctx.beginPath();
      ctx.ellipse(x + 12 * sx, y + 20 * sy, 6, 14, sx * sy * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + 20 * sx, y + 12 * sy, 14, 6, sx * sy * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (style === 'DIAMOND') {
      ctx.beginPath();
      ctx.moveTo(x + 14 * sx, y);
      ctx.lineTo(x + 28 * sx, y + 14 * sy);
      ctx.lineTo(x + 14 * sx, y + 28 * sy);
      ctx.lineTo(x, y + 14 * sy);
      ctx.closePath();
      ctx.stroke();
    } else if (style === 'FLORAL_VINE') {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 42 * sx, y + 8 * sy, x + 12 * sx, y + 42 * sy, x + 32 * sx, y + 66 * sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export async function renderTicket(canvas, ticket, scale = 2) {
  const english = String(ticket.languageMode).toLowerCase() === 'en';
  if (![2, 3].includes(scale)) throw new Error('Choose 2× or 3× resolution');
  await loadFonts();
  if (!ticket.qrCodeDataUri) {
    throw new Error(english ? 'The QR code is unavailable. Reload the ticket before downloading.' : 'មិនមានកូដ QR ទេ។ សូមផ្ទុកសំបុត្រឡើងវិញមុនទាញយក។');
  }

  const appearance = ticket.appearance || {};
  const design = appearance.design || {};
  const palette = resolveTicketPalette(design);
  const backgroundUrl = appearance.backgroundUrl || null;
  const coverUrl = appearance.coverUrl || null;
  const [background, cover, qr] = await Promise.all([
    image(backgroundUrl),
    image(coverUrl),
    image(ticket.qrCodeDataUri),
  ]);

  const fontTierMul = design.fontScale === 'SM' ? 0.9 : design.fontScale === 'LG' ? 1.12 : 1;
  const qrSizePx = design.qrSize === 'SM' ? 148 : design.qrSize === 'LG' ? 196 : 176;
  const qrPosition = design.qrPosition || 'BOTTOM';
  const headingFamily = FONTS[design.font] || FONTS.MOUL;
  const bodyFamily = design.font === 'CORMORANT' ? FONTS.CORMORANT : FONTS.KANTUMRUY;

  const target = document.createElement('canvas');
  target.width = WIDTH * scale;
  target.height = HEIGHT * scale;
  const ctx = target.getContext('2d');
  ctx.scale(scale, scale);

  // Ticket silhouette with dual perforated stub notches
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 28);
  for (const x of [0, WIDTH]) {
    ctx.moveTo(x + 19, 630);
    ctx.arc(x, 630, 19, 0, Math.PI * 2);
  }
  ctx.clip('evenodd');

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (design.layout !== 'MINIMAL') {
    const paperSheen = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    paperSheen.addColorStop(0, palette.darkSurface ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.5)');
    paperSheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    paperSheen.addColorStop(1, palette.darkSurface ? 'rgba(216,180,103,0.1)' : 'rgba(215,189,133,0.16)');
    ctx.fillStyle = paperSheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  drawPattern(ctx, design.backgroundPattern || (design.layout === 'CELESTIAL' ? 'CELESTIAL_STARS' : 'NONE'), palette.accent);

  if (background) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.4, design.backgroundOpacity ?? 0.12));
    crop(ctx, background, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  // Frames
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = design.frame === 'ORNATE_KBACH' ? 2 : 1.5;
  if (design.frame !== 'NONE') {
    ctx.strokeRect(20, 20, 560, 860);
    if (design.frame === 'DOUBLE' || design.frame === 'ORNATE_KBACH') {
      ctx.strokeRect(27, 27, 546, 846);
    }
    if (design.frame === 'ORNATE_KBACH') {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(33, 33, 534, 834);
      ctx.restore();
    }
  }

  const resolvedCorner = design.cornerOrnament || (design.layout === 'FLORAL' ? 'FLORAL_VINE' : design.layout === 'APSARA' ? 'LOTUS' : design.layout === 'MINIMAL' ? 'NONE' : 'KBACH_CLASSIC');
  drawCornerOrnaments(ctx, resolvedCorner, palette.accent);

  if (design.layout === 'MINIMAL') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(42, 42, 4, 240);
  } else if (design.layout === 'IVORY' || design.layout === 'APSARA') {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.arc(300, 294, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  const names = [ticket.hostName, ticket.partnerName].filter(Boolean).join(' & ');
  const showCeremony = design.showCeremonyLabel !== false;
  const ceremonyText = (design.ceremonyLabel || design.header || '').trim();

  if (cover) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(42, 42, 516, 292, 16);
    ctx.clip();
    crop(ctx, cover, 42, 42, 516, 292, design.coverFocusX ?? 50, design.coverFocusY ?? 50, design.coverFit || 'COVER');
    const shade = ctx.createLinearGradient(0, 42, 0, 334);
    shade.addColorStop(0, 'rgba(12, 26, 22, 0.78)');
    shade.addColorStop(0.32, 'rgba(12, 26, 22, 0.24)');
    shade.addColorStop(1, 'rgba(12, 26, 22, 0.92)');
    ctx.fillStyle = shade;
    ctx.fillRect(42, 42, 516, 292);
    ctx.restore();

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(42, 42, 516, 292, 16);
    ctx.stroke();

    if (showCeremony) {
      drawText(ctx, ceremonyText, 300, 82, { size: Math.round(16 * fontTierMul), maxLines: 2, width: 450, color: '#fff7e8', family: headingFamily });
    }
    drawText(ctx, names || ticket.title, 300, 238, { size: Math.round(24 * fontTierMul), width: 450, maxLines: 2, color: '#ffffff', family: headingFamily });
    if (names) {
      drawText(ctx, ticket.title, 300, 306, { size: 12, width: 450, maxLines: 1, color: '#f7ead2', family: bodyFamily });
    }
  } else {
    if (showCeremony) {
      drawText(ctx, ceremonyText, 300, 78, { size: Math.round(17 * fontTierMul), maxLines: 2, color: palette.accent, family: headingFamily });
    }
    drawText(ctx, names || ticket.title, 300, 142, { size: Math.round(25 * fontTierMul), maxLines: 2, color: palette.primary, family: headingFamily });
    if (names) {
      drawText(ctx, ticket.title, 300, 214, { size: 14, maxLines: 2, color: palette.bodyInk, family: bodyFamily });
    }
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.9;
    for (const radius of [31, 37]) {
      ctx.beginPath(); ctx.arc(300, 294, radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    drawText(ctx, 'គ', 300, 294, { family: 'Ticket Moul', size: 26, width: 56, maxLines: 1, color: palette.accent });
  }

  drawText(
    ctx,
    ticket.kind === 'GUEST' ? (english ? 'Reserved for' : 'ជូនចំពោះ') : (english ? 'General invitation' : 'សំបុត្រអញ្ជើញទូទៅ'),
    300,
    376,
    { size: 13, maxLines: 1, color: palette.mutedInk, family: bodyFamily }
  );
  drawText(ctx, ticket.guestName || (english ? 'You and your family' : 'លោកអ្នក និងក្រុមគ្រួសារ'), 300, 418, {
    size: Math.round(24 * fontTierMul),
    maxLines: 2,
    family: headingFamily,
    color: palette.primary,
    lineHeight: 1.7,
  });

  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.85;
  ctx.beginPath(); ctx.moveTo(82, 486); ctx.lineTo(518, 486); ctx.stroke();
  ctx.restore();

  const showDate = design.showDate !== false;
  const showVenue = design.showVenue !== false;
  if (showDate) {
    drawText(ctx, [ticket.eventDate, ticket.eventTime?.slice(0, 5)].filter(Boolean).join(' · '), 300, 518, {
      size: Math.round(17 * fontTierMul),
      maxLines: 1,
      color: palette.bodyInk,
      family: bodyFamily,
    });
  }
  if (showVenue) {
    drawText(ctx, ticket.venueName || '', 300, showDate ? 552 : 522, {
      size: Math.round(14 * fontTierMul),
      maxLines: 2,
      color: palette.mutedInk,
      family: bodyFamily,
    });
  }

  const details = [
    design.showTable !== false && ticket.tableName && `${english ? 'Table' : 'តុ'} ${ticket.tableName}`,
    design.showTable !== false && ticket.seatNumber && `${english ? 'Seat' : 'កៅអី'} ${ticket.seatNumber}`,
    design.showSeatCount !== false && ticket.seatCount && `${english ? 'Guests' : 'ភ្ញៀវ'} ${ticket.seatCount}`,
    design.showGroup && ticket.group,
  ]
    .filter(Boolean)
    .join(' · ');
  drawText(ctx, details, 300, 606, { size: 13, maxLines: 1, color: palette.primary, family: bodyFamily });

  // Dashed tear line at stub boundary
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(32, 630); ctx.lineTo(568, 630); ctx.stroke();
  ctx.restore();

  const pad = 12;
  const boxSize = qrSizePx + pad * 2;
  const qrY = 640 + Math.max(0, Math.round((204 - boxSize) / 2));
  const qrX = qrPosition === 'LEFT' ? 54 : qrPosition === 'RIGHT' ? WIDTH - 54 - boxSize : Math.round((WIDTH - boxSize) / 2);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(qrX, qrY, boxSize, boxSize, 12);
  ctx.fill();
  if (qr) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, qrX + pad, qrY + pad, qrSizePx, qrSizePx);
  }

  if (qrPosition === 'LEFT' || qrPosition === 'RIGHT') {
    const infoX = qrPosition === 'LEFT' ? qrX + boxSize + 140 : 185;
    drawText(ctx, english ? 'CHECK-IN PASS' : 'ប័ណ្ណស្កេនចូលពិធី', infoX, 712, {
      size: 13,
      width: 245,
      maxLines: 1,
      color: palette.accent,
      family: bodyFamily,
    });
    drawText(ctx, design.footer || (english ? 'Present this code at entrance' : 'បង្ហាញ QR នេះនៅច្រកចូល'), infoX, 748, {
      size: 12,
      width: 245,
      maxLines: 3,
      color: palette.mutedInk,
      family: bodyFamily,
    });
  } else {
    drawText(ctx, design.footer || (english ? 'Present this code at the entrance' : 'សូមបង្ហាញកូដនេះនៅច្រកចូល'), 300, 855, {
      size: 11,
      width: 490,
      maxLines: 2,
      lineHeight: 1.5,
      color: palette.mutedInk,
      family: bodyFamily,
    });
  }

  drawText(ctx, 'គូព្រេង · Koupreng', 300, 884, { size: 9, maxLines: 1, color: palette.accent, family: bodyFamily });
  ctx.restore();

  canvas.width = target.width;
  canvas.height = target.height;
  canvas.getContext('2d').drawImage(target, 0, 0);
  return canvas;
}

export function ticketBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Ticket export failed. Retry.'))),
      'image/png'
    )
  );
}
