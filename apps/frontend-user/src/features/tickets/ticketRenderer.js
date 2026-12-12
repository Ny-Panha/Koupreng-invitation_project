import { normalizeTicketDesign, resolveTicketPalette } from './ticketCatalog';
import {
  formatEnglishDateTimeLine,
  formatKhmerDateLabel,
  formatKhmerTimeLabel,
  toKhmerDigits,
} from './ticketFormat';
import {
  drawRoyalMonogramHeader,
  drawRoyalOuterFrame,
  drawRoyalQrBrackets,
  TICKET_NOTCH_Y,
} from './ticketOrnaments';

const WIDTH = 600;
const HEIGHT = 900;
let fonts;
const images = new Map();
const FONTS = {
  MOUL: 'Ticket Moul',
  KANTUMRUY: 'Ticket Khmer',
  BATTAMBANG: 'Ticket Battambang Bold',
  CORMORANT: 'Ticket Cormorant',
  PREAHVIHEAR: 'Ticket Preahvihear',
  SIEMREAP: 'Ticket Siemreap',
};

const FONT_SOURCES = [
  ['Ticket Moul', '/fonts/silk-heritage/Moul-Regular.woff2'],
  ['Ticket Khmer', '/fonts/silk-heritage/KantumruyPro.woff2'],
  ['Ticket Cormorant', '/fonts/silk-heritage/CormorantGaramond.woff2'],
  ['Ticket Battambang Bold', '/fonts/khmer/Battambang-Bold.woff2'],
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

function image(url, { optional = false } = {}) {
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
          if (optional) {
            resolve(null);
          } else {
            reject(new Error('An image could not be loaded. Check its availability and retry.'));
          }
        };
        img.src = url;
      })
    );
  }
  return images.get(url);
}

export function wrapTicketText(context, textValue, maxWidth) {
  const graphemes = Array.from(
    new Intl.Segmenter('km', { granularity: 'grapheme' }).segment(String(textValue || '')),
    (item) => item.segment
  );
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
  {
    size = 18,
    width = 480,
    maxLines = 3,
    lineHeight = 1.65,
    family = FONTS.KANTUMRUY,
    weight = '400',
    color = '#212520',
    align = 'center',
  } = {}
) {
  if (!value && value !== 0) return;
  let currentSize = size;
  let lines;
  do {
    ctx.font = `${weight} ${currentSize}px "${family}", "${FONTS.KANTUMRUY}", "Noto Sans Khmer", sans-serif`;
    lines = wrapTicketText(ctx, value, width);
    if (lines.length <= maxLines || currentSize <= 10) break;
    currentSize -= 1;
  } while (currentSize >= 10);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const totalHeight = (lines.length - 1) * currentSize * lineHeight;
  const startY = y - totalHeight / 2;
  lines.forEach((line, index) => ctx.fillText(line, x, startY + index * currentSize * lineHeight));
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
    ctx.globalAlpha = 0.045;
    ctx.lineWidth = 1;
    for (let x = 40; x < WIDTH - 40; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, HEIGHT - 40); ctx.stroke();
    }
    for (let y = 40; y < HEIGHT - 40; y += 40) {
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(WIDTH - 40, y); ctx.stroke();
    }
  } else if (pattern === 'KBACH_DIAMOND') {
    ctx.globalAlpha = 0.05;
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
    ctx.globalAlpha = 0.032;
    ctx.lineWidth = 1;
    for (let i = -HEIGHT; i < WIDTH + HEIGHT; i += 28) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + HEIGHT * 0.45, HEIGHT); ctx.stroke();
    }
  } else if (pattern === 'CELESTIAL_STARS') {
    ctx.globalAlpha = 0.12;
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

export async function renderTicket(canvas, ticket, scale = 2) {
  const english = String(ticket.languageMode).toLowerCase() === 'en';
  if (![2, 3].includes(scale)) throw new Error('Choose 2× or 3× resolution');
  await loadFonts();
  if (!ticket.qrCodeDataUri) {
    throw new Error(
      english
        ? 'The QR code is unavailable. Reload the ticket before downloading.'
        : 'មិនមានកូដ QR ទេ។ សូមផ្ទុកសំបុត្រឡើងវិញមុនទាញយក។'
    );
  }

  const appearance = ticket.appearance || {};
  const design = normalizeTicketDesign(appearance.design || {});
  const palette = resolveTicketPalette(design);
  const backgroundUrl = appearance.backgroundUrl || null;
  const primaryCoverUrl = appearance.coverUrl || null;
  const fallbackCoverUrl = primaryCoverUrl ? null : ticket.fallbackCoverUrl || null;
  const [background, cover, qr] = await Promise.all([
    image(backgroundUrl),
    primaryCoverUrl ? image(primaryCoverUrl) : image(fallbackCoverUrl, { optional: true }),
    image(ticket.qrCodeDataUri),
  ]);

  const fontTierMul = design.fontScale === 'SM' ? 0.92 : design.fontScale === 'LG' ? 1.08 : 1;
  const qrSizePx = design.qrSize === 'SM' ? 156 : design.qrSize === 'LG' ? 198 : 182;
  const qrPosition = design.qrPosition || 'BOTTOM';
  const isKhmerHeading = design.font === 'MOUL' || design.font === 'PREAHVIHEAR' || !english;
  const displayFamily = FONTS[design.font] || FONTS.CORMORANT;
  const dateFamily = FONTS.BATTAMBANG;
  const bodyFamily = FONTS.KANTUMRUY;

  const target = document.createElement('canvas');
  target.width = WIDTH * scale;
  target.height = HEIGHT * scale;
  const ctx = target.getContext('2d');
  ctx.scale(scale, scale);

  // Ticket silhouette with dual perforated semicircular side notches at TICKET_NOTCH_Y
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 28);
  for (const x of [0, WIDTH]) {
    ctx.moveTo(x + 17, TICKET_NOTCH_Y);
    ctx.arc(x, TICKET_NOTCH_Y, 17, 0, Math.PI * 2);
  }
  ctx.clip('evenodd');

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (design.layout !== 'MINIMAL') {
    const paperSheen = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    paperSheen.addColorStop(0, palette.darkSurface ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.65)');
    paperSheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    paperSheen.addColorStop(1, palette.darkSurface ? 'rgba(216,180,103,0.08)' : 'rgba(218,186,125,0.14)');
    ctx.fillStyle = paperSheen;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  drawPattern(ctx, design.backgroundPattern || 'NONE', palette.accent);

  if (background) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.32, design.backgroundOpacity ?? 0.1));
    crop(ctx, background, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  // Upper photographic header matching reference proportions (clean bleed & soft fade into ivory paper)
  const photoX = 24;
  const photoY = 24;
  const photoW = WIDTH - 48;
  const photoH = 236;
  if (cover) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(photoX, photoY, photoW, photoH, [18, 18, 0, 0]);
    ctx.clip();
    crop(ctx, cover, photoX, photoY, photoW, photoH, design.coverFocusX ?? 50, design.coverFocusY ?? 38, design.coverFit || 'COVER');

    const fade = ctx.createLinearGradient(0, photoY + photoH - 96, 0, photoY + photoH);
    fade.addColorStop(0, palette.darkSurface ? 'rgba(15, 39, 32, 0)' : 'rgba(255, 252, 247, 0)');
    fade.addColorStop(0.65, palette.darkSurface ? 'rgba(15, 39, 32, 0.72)' : 'rgba(255, 252, 247, 0.75)');
    fade.addColorStop(1, palette.paper);
    ctx.fillStyle = fade;
    ctx.fillRect(photoX, photoY + photoH - 96, photoW, 96);
    ctx.restore();
  } else {
    drawRoyalMonogramHeader(ctx, palette.paper, palette.goldTitle, palette.primary, photoX, photoY, photoW, photoH);
  }

  // Royal stationery border & corners drawn above photo perimeter so frame cleanly finishes edges
  const resolvedCorner =
    design.cornerOrnament ||
    (design.layout === 'FLORAL' ? 'FLORAL_VINE' : design.layout === 'APSARA' ? 'LOTUS' : design.layout === 'MINIMAL' ? 'NONE' : 'KBACH_CLASSIC');
  drawRoyalOuterFrame(ctx, design, palette, resolvedCorner);

  // Subtle side notch contour stroke so cutout edges feel crisp on pale backgrounds
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, TICKET_NOTCH_Y, 17, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WIDTH, TICKET_NOTCH_Y, 17, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.restore();

  // Ceremony / Couple / Host headline in warm gold right below faded photo seam
  const coupleNames = [ticket.hostName, ticket.partnerName].filter(Boolean).join(' & ');
  const headline = coupleNames || ticket.title || (english ? 'Special Celebration' : 'កម្មវិធីសិរីមង្គល');
  const headlineSize = headline.length > 26 ? 20 : 24;
  drawText(ctx, headline, WIDTH / 2, 286, {
    size: Math.round(headlineSize * fontTierMul),
    width: 520,
    maxLines: 2,
    lineHeight: 1.45,
    family: /[\u1780-\u17FF]/.test(headline) ? (isKhmerHeading ? FONTS.MOUL : FONTS.BATTAMBANG) : FONTS.CORMORANT,
    weight: '600',
    color: palette.goldTitle,
  });

  // Bilingual Date & Time block (Khmer ceremonial primary + English supporting line)
  const khDate = formatKhmerDateLabel(ticket.eventDate);
  const khTime = formatKhmerTimeLabel(ticket.eventTime);
  const enLine = formatEnglishDateTimeLine(ticket.eventDate, ticket.eventTime);

  const showDate = design.showDate !== false;
  if (showDate && khDate) {
    drawText(ctx, khDate, WIDTH / 2, 344, {
      size: Math.round(20 * fontTierMul),
      width: 500,
      maxLines: 1,
      family: dateFamily,
      weight: '700',
      color: palette.bodyInk,
    });
  }
  if (showDate && khTime) {
    drawText(ctx, khTime, WIDTH / 2, 384, {
      size: Math.round(17 * fontTierMul),
      width: 480,
      maxLines: 1,
      family: bodyFamily,
      weight: '600',
      color: palette.goldTitle,
    });
  }
  if (showDate && enLine) {
    drawText(ctx, enLine, WIDTH / 2, 418, {
      size: Math.round(13.5 * fontTierMul),
      width: 490,
      maxLines: 1,
      family: FONTS.CORMORANT,
      weight: '600',
      color: palette.mutedInk,
    });
  }
  if (design.showVenue !== false && ticket.venueName) {
    drawText(ctx, ticket.venueName, WIDTH / 2, showDate ? 450 : 368, {
      size: Math.round(13 * fontTierMul),
      width: 470,
      maxLines: 1,
      family: bodyFamily,
      weight: '500',
      color: palette.mutedInk,
    });
  }

  // Perforated tear divider aligned directly between left & right notches
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(26, TICKET_NOTCH_Y);
  ctx.lineTo(WIDTH - 26, TICKET_NOTCH_Y);
  ctx.stroke();
  ctx.restore();

  // Lower pass stub: Invitation salutation + Guest Name + Seat pill + Framed QR + Instructions
  const salutation =
    ticket.kind === 'GUEST'
      ? english
        ? 'Cordially Invited'
        : 'សូមគោរពអញ្ជើញ'
      : english
        ? 'Official Event Invitation'
        : 'សំបុត្រអញ្ជើញទូទៅ';

  drawText(ctx, salutation, WIDTH / 2, 514, {
    size: Math.round(13.5 * fontTierMul),
    width: 460,
    maxLines: 1,
    family: english ? FONTS.CORMORANT : bodyFamily,
    weight: '500',
    color: palette.mutedInk,
  });

  const displayGuestName = ticket.guestName || (english ? 'Honored Guest & Family' : 'ភ្ញៀវកិត្តិយស និងក្រុមគ្រួសារ');
  drawText(ctx, displayGuestName, WIDTH / 2, 554, {
    size: Math.round(25 * fontTierMul),
    width: 492,
    maxLines: 2,
    lineHeight: 1.5,
    family: /[\u1780-\u17FF]/.test(displayGuestName) ? FONTS.BATTAMBANG : displayFamily,
    weight: /[\u1780-\u17FF]/.test(displayGuestName) ? '700' : '600',
    color: palette.goldTitle,
  });

  const detailTokens = [
    design.showTable !== false && ticket.tableName && `${english ? 'Table' : 'តុ'} ${ticket.tableName}`,
    design.showTable !== false && ticket.seatNumber && `${english ? 'Seat' : 'កៅអី'} ${ticket.seatNumber}`,
    design.showSeatCount !== false && ticket.seatCount && ticket.seatCount > 0 && `${toKhmerDigits(ticket.seatCount)} ${english ? (ticket.seatCount > 1 ? 'Guests' : 'Guest') : 'នាក់'}`,
    design.showGroup && ticket.group,
  ].filter(Boolean);

  const hasDetailsLine = detailTokens.length > 0 && ticket.kind === 'GUEST';
  if (hasDetailsLine) {
    drawText(ctx, detailTokens.join(' · '), WIDTH / 2, 590, {
      size: 12.5,
      width: 460,
      maxLines: 1,
      family: bodyFamily,
      weight: '600',
      color: palette.mutedInk,
    });
  }

  // QR placement with generous white quiet zone + 4 external champagne-gold L-brackets
  const qrPad = 12;
  const qrBoxSize = qrSizePx + qrPad * 2;
  const qrY = hasDetailsLine ? 610 : 596;
  const qrX =
    qrPosition === 'LEFT'
      ? 52
      : qrPosition === 'RIGHT'
        ? WIDTH - 52 - qrBoxSize
        : Math.round((WIDTH - qrBoxSize) / 2);

  // Pure white quiet-zone bed (high contrast even on dark Celestial preset)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 10);
  ctx.fill();

  if (qr) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, qrX + qrPad, qrY + qrPad, qrSizePx, qrSizePx);
    ctx.imageSmoothingEnabled = true;
  }

  drawRoyalQrBrackets(ctx, qrX, qrY, qrBoxSize, palette.goldTitle);

  if (qrPosition === 'LEFT' || qrPosition === 'RIGHT') {
    const infoX = qrPosition === 'LEFT' ? qrX + qrBoxSize + 140 : 185;
    drawText(ctx, english ? 'PERSONAL CHECK-IN PASS' : 'ប័ណ្ណស្កេនចូលពិធី', infoX, qrY + 64, {
      size: 13.5,
      width: 245,
      maxLines: 1,
      family: bodyFamily,
      weight: '700',
      color: palette.goldTitle,
    });
    drawText(
      ctx,
      design.footer || (english ? 'Scan to open invitation & check in' : 'ស្កេន ដើម្បីបើកធៀប និងចុះវត្តមាន'),
      infoX,
      qrY + 102,
      {
        size: 12,
        width: 245,
        maxLines: 3,
        family: bodyFamily,
        color: palette.mutedInk,
      }
    );
  } else {
    const footerInstruction =
      ticket.kind === 'GUEST'
        ? design.footer || (english ? 'Scan to open invitation & send wishes' : 'ស្កេន ដើម្បីបើកធៀប និងកត់ចំណងដៃ')
        : english
          ? 'Scan to open the event invitation'
          : 'ស្កេន ដើម្បីបើកធៀបអញ្ជើញកម្មវិធី';
    drawText(ctx, footerInstruction, WIDTH / 2, qrY + qrBoxSize + 28, {
      size: 12,
      width: 490,
      maxLines: 2,
      lineHeight: 1.5,
      family: bodyFamily,
      weight: '500',
      color: palette.mutedInk,
    });
  }

  const brandingText =
    ticket.planLabel || (english ? 'Crafted digitally by Koupreng' : 'រចនាធៀបឌីជីថលដោយ Koupreng');
  drawText(ctx, brandingText, WIDTH / 2, 876, {
    size: 10.5,
    width: 460,
    maxLines: 1,
    family: bodyFamily,
    weight: '500',
    color: palette.mutedInk,
  });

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
