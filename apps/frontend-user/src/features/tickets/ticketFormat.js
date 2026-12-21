const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
const KHMER_WEEKDAYS = [
  'ថ្ងៃអាទិត្យ',
  'ថ្ងៃច័ន្ទ',
  'ថ្ងៃអង្គារ',
  'ថ្ងៃពុធ',
  'ថ្ងៃព្រហស្បតិ៍',
  'ថ្ងៃសុក្រ',
  'ថ្ងៃសៅរ៍',
];
const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
];

export function toKhmerDigits(value) {
  return String(value ?? '').replace(/[0-9]/g, (digit) => KHMER_DIGITS[Number(digit)]);
}

function parseIsoDate(dateValue) {
  if (!dateValue) return null;
  const match = String(dateValue).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const dt = new Date(Date.UTC(year, month, day, 12, 0, 0));
    if (!Number.isNaN(dt.getTime())) {
      return { dt, year, month, day, weekday: dt.getUTCDay() };
    }
  }
  const fallback = new Date(dateValue);
  if (Number.isNaN(fallback.getTime())) return null;
  return {
    dt: fallback,
    year: fallback.getFullYear(),
    month: fallback.getMonth(),
    day: fallback.getDate(),
    weekday: fallback.getDay(),
  };
}

function parseTimeParts(timeValue) {
  if (!timeValue) return null;
  const match = String(timeValue).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (Number.isNaN(hour24) || Number.isNaN(minute) || hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return { hour24, minute };
}

export function formatKhmerDateLabel(dateValue) {
  const parsed = parseIsoDate(dateValue);
  if (!parsed) return '';
  return `${KHMER_WEEKDAYS[parsed.weekday]} ទី${toKhmerDigits(parsed.day)} ខែ${KHMER_MONTHS[parsed.month]} ឆ្នាំ${toKhmerDigits(parsed.year)}`;
}

export function formatKhmerTimeLabel(timeValue) {
  const parsed = parseTimeParts(timeValue);
  if (!parsed) return '';
  const { hour24, minute } = parsed;
  const hour12 = hour24 % 12 || 12;
  const period =
    hour24 < 5
      ? 'យប់'
      : hour24 < 12
        ? 'ព្រឹក'
        : hour24 < 17
          ? 'រសៀល'
          : hour24 < 20
            ? 'ល្ងាច'
            : 'យប់';
  return `វេលាម៉ោង ${toKhmerDigits(hour12)}:${toKhmerDigits(String(minute).padStart(2, '0'))} ${period}`;
}

export function formatEnglishDateTimeLine(dateValue, timeValue) {
  const parsedDate = parseIsoDate(dateValue);
  const parsedTime = parseTimeParts(timeValue);
  const datePart = parsedDate
    ? new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(parsedDate.dt)
    : '';
  let timePart = '';
  if (parsedTime) {
    const suffix = parsedTime.hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = String(parsedTime.hour24 % 12 || 12).padStart(2, '0');
    const min = String(parsedTime.minute).padStart(2, '0');
    timePart = `${hour12}:${min} ${suffix}`;
  }
  return [datePart, timePart].filter(Boolean).join(' • ');
}

export function buildTicketFilename(ticket, kind = 'ticket') {
  const clean = (val, fallback) =>
    String(val || fallback)
      .normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || fallback;
  const eventPart = clean(ticket?.title, 'Event');
  const guestPart = ticket?.guestName ? clean(ticket.guestName, 'Guest') : 'General';
  if (kind === 'qr') {
    return `Koupreng-QR-${guestPart}.png`;
  }
  return `Koupreng-${eventPart}-${guestPart}.png`;
}

export async function createStandaloneQrPngFile(ticket) {
  if (!ticket?.qrCodeDataUri) {
    throw new Error('QR code is unavailable for download.');
  }
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode QR image for export.'));
    el.src = ticket.qrCodeDataUri;
  });

  const size = 640;
  const quiet = 56;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, quiet, quiet, size - quiet * 2, size - quiet * 2);

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((res) => (res ? resolve(res) : reject(new Error('QR export failed.'))), 'image/png')
  );
  return new File([blob], buildTicketFilename(ticket, 'qr'), { type: 'image/png' });
}
