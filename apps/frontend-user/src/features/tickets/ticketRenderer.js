import { normalizeTicketDesign, resolveTicketPalette } from './ticketCatalog';
import {
  formatEnglishDateTimeLine,
  formatKhmerDateLabel,
  formatKhmerTimeLabel,
} from './ticketFormat';
import {
  drawReferenceHeaderFallback,
  drawReferenceQrBrackets,
  REF_CORNER_RADIUS,
  REF_NOTCH_RADIUS,
  REF_NOTCH_Y,
  REF_TICKET_HEIGHT,
  REF_TICKET_WIDTH,
  traceTicketSilhouettePath,
} from './ticketOrnaments';

const WIDTH = REF_TICKET_WIDTH; // 391 (3x => 1173px export)
const HEIGHT = REF_TICKET_HEIGHT; // 672 (3x => 2016px export)

let fonts;
const images = new Map();
const FONTS = {
  MOUL: 'Ticket Moul',
  KANTUMRUY: 'Ticket Khmer',
  BATTAMBANG: 'Ticket Battambang Bold',
  CORMORANT: 'Ticket Cormorant',
  PREAHVIHEAR: 'Ticket Preahvihear',
  SIEMREAP: 'Ticket Siemreap',
  PLAYFAIR: 'Ticket Playfair Bold',
};

const FONT_SOURCES = [
  ['Ticket Moul', '/fonts/silk-heritage/Moul-Regular.woff2', { weight: '400' }],
  ['Ticket Khmer', '/fonts/silk-heritage/KantumruyPro.woff2', { weight: '100 900' }],
  ['Ticket Cormorant', '/fonts/silk-heritage/CormorantGaramond.woff2', { weight: '100 900' }],
  ['Ticket Battambang Bold', '/fonts/khmer/Battambang-Bold.woff2', { weight: '700' }],
  ['Ticket Preahvihear', '/fonts/creative/preahvihear-khmer.woff2', { weight: '400' }],
  ['Ticket Siemreap', '/fonts/creative/siemreap-khmer.woff2', { weight: '400' }],
  ['Ticket Playfair Bold', '/fonts/template-defaults/PlayfairDisplay.woff2', { weight: '100 900' }],
];

async function loadFonts() {
  fonts ||= Promise.all(
    FONT_SOURCES.map(async ([name, url, descriptors]) => {
      const face = new FontFace(name, `url(${url})`, descriptors);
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
    size = 15,
    width = 336,
    maxLines = 2,
    lineHeight = 1.48,
    family = FONTS.KANTUMRUY,
    weight = '400',
    color = '#292622',
    align = 'center',
  } = {}
) {
  if (!value && value !== 0) return;
  let currentSize = size;
  let lines;
  do {
    ctx.font = `${weight} ${currentSize}px "${family}", "${FONTS.KANTUMRUY}", "Noto Sans Khmer", sans-serif`;
    lines = wrapTicketText(ctx, value, width);
    if (lines.length <= maxLines || currentSize <= 9) break;
    currentSize -= 0.5;
  } while (currentSize >= 9);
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

export async function renderTicket(canvas, ticket, scale = 3) {
  const english = String(ticket.languageMode).toLowerCase() === 'en';
  if (![1, 2, 3].includes(scale)) throw new Error('Choose 1×, 2× or 3× resolution');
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
  const primaryCoverUrl = appearance.coverUrl || ticket.coverUrl || ticket.coverImageUrl || null;
  const fallbackCoverUrl = primaryCoverUrl ? null : ticket.fallbackCoverUrl || null;
  const [background, cover, qr] = await Promise.all([
    image(backgroundUrl, { optional: true }),
    primaryCoverUrl ? image(primaryCoverUrl) : image(fallbackCoverUrl, { optional: true }),
    image(ticket.qrCodeDataUri),
  ]);

  const fontTierMul = design.fontScale === 'SM' ? 0.94 : design.fontScale === 'LG' ? 1.06 : 1;
  const isKhmerHeading = design.font === 'MOUL' || design.font === 'PREAHVIHEAR' || !english;

  const target = document.createElement('canvas');
  target.width = WIDTH * scale;
  target.height = HEIGHT * scale;
  const ctx = target.getContext('2d');
  ctx.scale(scale, scale);

  // 1. Clip entire ticket canvas to the exact continuous notched card path (preserving transparent cutouts on PNG export)
  ctx.save();
  traceTicketSilhouettePath(ctx, {
    inset: 0.75,
    width: WIDTH,
    height: HEIGHT,
    radius: REF_CORNER_RADIUS,
    notchY: REF_NOTCH_Y,
    notchRadius: REF_NOTCH_RADIUS,
  });
  ctx.clip();

  // Pure white admission pass interior (#FFFFFF)
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (background) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.14, design.backgroundOpacity ?? 0.08));
    crop(ctx, background, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  // 2. Full-bleed upper photograph header with smooth photo-to-white vertical fade
  const photoX = 1;
  const photoY = 1;
  const photoW = WIDTH - 2;
  const photoH = 198;
  if (cover) {
    crop(
      ctx,
      cover,
      photoX,
      photoY,
      photoW,
      photoH,
      design.coverFocusX ?? 50,
      design.coverFocusY ?? 36,
      design.coverFit || 'COVER'
    );
    const fade = ctx.createLinearGradient(0, photoY + photoH - 86, 0, photoY + photoH + 2);
    fade.addColorStop(0, 'rgba(255, 255, 255, 0)');
    fade.addColorStop(0.55, 'rgba(255, 255, 255, 0.72)');
    fade.addColorStop(0.92, 'rgba(255, 255, 255, 0.98)');
    fade.addColorStop(1, '#ffffff');
    ctx.fillStyle = fade;
    ctx.fillRect(photoX, photoY + photoH - 86, photoW, 88);
  } else {
    drawReferenceHeaderFallback(ctx, palette.paper, palette.accent, photoX, photoY, photoW, photoH);
  }

  // 3. Upper stub typography: Event/Couple headline -> Khmer date -> Khmer time -> EN date/time
  const coupleNames = [ticket.hostName, ticket.partnerName].filter(Boolean).join(' & ');
  const headline = coupleNames || ticket.title || (english ? 'Special Celebration' : 'កម្មវិធីសិរីមង្គល');
  const headlineIsKhmer = /[\u1780-\u17FF]/.test(headline);
  const headlineSize = headline.length > 26 ? 17 : headline.length > 16 ? 19.5 : 22;

  drawText(ctx, headline, WIDTH / 2, 188, {
    size: Math.round((headlineSize + 1) * fontTierMul),
    width: 342,
    maxLines: 2,
    lineHeight: 1.38,
    family: headlineIsKhmer ? (isKhmerHeading ? FONTS.MOUL : FONTS.BATTAMBANG) : FONTS.PLAYFAIR,
    weight: '800',
    color: palette.goldTitle,
  });

  const khDate = formatKhmerDateLabel(ticket.eventDate);
  const khTime = formatKhmerTimeLabel(ticket.eventTime);
  const enLine = formatEnglishDateTimeLine(ticket.eventDate, ticket.eventTime);

  const showDate = design.showDate !== false;
  if (showDate && khDate) {
    drawText(ctx, khDate, WIDTH / 2, 226, {
      size: Math.round(18 * fontTierMul),
      width: 348,
      maxLines: 1,
      family: FONTS.BATTAMBANG,
      weight: '700',
      color: palette.dateInk,
    });
  }
  if (showDate && khTime) {
    drawText(ctx, khTime, WIDTH / 2, 256, {
      size: Math.round(15 * fontTierMul),
      width: 330,
      maxLines: 1,
      family: FONTS.KANTUMRUY,
      weight: '600',
      color: palette.goldTime,
    });
  }
  if (showDate && enLine) {
    drawText(ctx, enLine, WIDTH / 2, 283, {
      size: Math.round(11.5 * fontTierMul),
      width: 344,
      maxLines: 1,
      family: FONTS.KANTUMRUY,
      weight: '500',
      color: palette.mutedInk,
    });
  }

  // 4. Horizontal dashed perforation divider aligned notch-to-notch at y = 310
  ctx.save();
  ctx.strokeStyle = '#DCD5CC';
  ctx.lineWidth = 1.25;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(18, REF_NOTCH_Y);
  ctx.lineTo(WIDTH - 18, REF_NOTCH_Y);
  ctx.stroke();
  ctx.restore();

  // 5. Lower pass stub: Formal greeting -> Prominent Gold Guest Name -> Centered QR & brackets -> Footer
  const salutation =
    ticket.kind === 'GUEST'
      ? english
        ? 'Cordially Invited'
        : 'សូមគោរពអញ្ជើញ'
      : english
        ? 'Official Event Invitation'
        : 'សំបុត្រអញ្ជើញទូទៅ';

  drawText(ctx, salutation, WIDTH / 2, 338, {
    size: Math.round(12.5 * fontTierMul),
    width: 310,
    maxLines: 1,
    family: english ? FONTS.CORMORANT : FONTS.KANTUMRUY,
    weight: '500',
    color: palette.footerInk,
  });

  const displayGuestName =
    ticket.guestName || (english ? 'Honored Guest & Family' : 'ភ្ញៀវកិត្តិយស និងក្រុមគ្រួសារ');
  const guestHasKhmer = /[\u1780-\u17FF]/.test(displayGuestName);
  drawText(ctx, displayGuestName, WIDTH / 2, 371, {
    size: Math.round((displayGuestName.length > 22 ? 19 : 23.5) * fontTierMul),
    width: 336,
    maxLines: 2,
    lineHeight: 1.42,
    family: guestHasKhmer ? FONTS.BATTAMBANG : FONTS.PLAYFAIR,
    weight: '800',
    color: palette.goldTitle,
  });

  // 6. Centered QR symbol (168x168 image including native PNG quiet zone) inside 192x192 bracket frame
  const bracketFrameSize = 192;
  const qrSize = 168;
  const bracketX = (WIDTH - bracketFrameSize) / 2; // 99.5
  const bracketY = 398;
  const qrX = bracketX + (bracketFrameSize - qrSize) / 2;
  const qrY = bracketY + (bracketFrameSize - qrSize) / 2;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bracketX + 2, bracketY + 2, bracketFrameSize - 4, bracketFrameSize - 4);

  if (qr) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, qrX, qrY, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;
  }

  drawReferenceQrBrackets(ctx, bracketX, bracketY, bracketFrameSize, palette.goldBracket);

  // 7. Subtle two-line footer directly below QR
  const footerInstruction =
    ticket.kind === 'GUEST'
      ? english
        ? 'Scan to open invitation & send wishes'
        : 'ស្កេន ដើម្បីបើកធៀប និងកត់ចំណងដៃ'
      : english
        ? 'Scan to open the event invitation'
        : 'ស្កេន ដើម្បីបើកធៀបអញ្ជើញកម្មវិធី';

  drawText(ctx, footerInstruction, WIDTH / 2, 608, {
    size: 11.2,
    width: 340,
    maxLines: 1,
    family: FONTS.KANTUMRUY,
    weight: '500',
    color: palette.footerInk,
  });

  const rawPlan = ticket.planLabel || ticket.planName || ticket.watermarkBrandName || null;
  const brandingText = rawPlan
    ? /^crafted|^រចនា/i.test(rawPlan)
      ? rawPlan
      : english
        ? `Crafted digitally with ${rawPlan}`
        : `រចនាធៀបឌីជីថលដោយ ${rawPlan}`
    : english
      ? 'Crafted digitally by Koupreng'
      : 'រចនាធៀបឌីជីថលដោយ Koupreng';

  drawText(ctx, brandingText, WIDTH / 2, 635, {
    size: 10.6,
    width: 332,
    maxLines: 1,
    family: FONTS.KANTUMRUY,
    weight: '500',
    color: palette.footerInk,
  });

  ctx.restore();

  // 8. Continuous thin champagne-gold outer stroke hugging rounded corners AND semicircular notches
  if (design.frame !== 'NONE') {
    ctx.save();
    traceTicketSilhouettePath(ctx, {
      inset: 0.75,
      width: WIDTH,
      height: HEIGHT,
      radius: REF_CORNER_RADIUS,
      notchY: REF_NOTCH_Y,
      notchRadius: REF_NOTCH_RADIUS,
    });
    ctx.strokeStyle = palette.borderStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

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
