import { guestInviteUrl } from "./guestMappers";

function normalizeNameKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizePhoneDigits(value) {
  const digits = String(value || "").replace(/\D+/g, "");
  if (digits.length < 7) return "";
  if (digits.startsWith("855") && digits.length >= 10) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

/**
 * Finds groups of loaded guest records that share either a normalized phone number
 * or normalized display name. Never deletes or merges records automatically.
 */
export function findPotentialDuplicates(guests = []) {
  if (!Array.isArray(guests) || guests.length < 2) return [];
  const groups = [];
  const coveredPairs = new Set();

  const byPhone = new Map();
  const byName = new Map();

  for (const guest of guests) {
    if (!guest) continue;
    const phoneKey = normalizePhoneDigits(guest.phone);
    if (phoneKey) {
      const bucket = byPhone.get(phoneKey) || [];
      bucket.push(guest);
      byPhone.set(phoneKey, bucket);
    }
    const nameKey = normalizeNameKey(guest.name || guest.guestName);
    if (nameKey && nameKey !== "guest") {
      const bucket = byName.get(nameKey) || [];
      bucket.push(guest);
      byName.set(nameKey, bucket);
    }
  }

  for (const [phoneKey, records] of byPhone.entries()) {
    if (records.length < 2) continue;
    const ids = records.map((r) => String(r.id)).sort().join(",");
    coveredPairs.add(ids);
    groups.push({
      id: `phone:${phoneKey}`,
      reason: "phone",
      matchValue: records[0].phone || phoneKey,
      records,
    });
  }

  for (const [nameKey, records] of byName.entries()) {
    if (records.length < 2) continue;
    const ids = records.map((r) => String(r.id)).sort().join(",");
    if (coveredPairs.has(ids)) continue;
    groups.push({
      id: `name:${nameKey}`,
      reason: "name",
      matchValue: records[0].name || records[0].guestName || nameKey,
      records,
    });
  }

  return groups;
}

export function buildFollowUpMessage(guest, currentDraft, publicInvitation, lang = "km") {
  const url = guestInviteUrl(currentDraft, guest, publicInvitation);
  const title = currentDraft?.title || publicInvitation?.title || (lang === "en" ? "our celebration" : "កម្មវិធីមង្គលរបស់យើង");
  const guestName = guest?.name || guest?.guestName || "";

  if (lang === "en") {
    const greeting = guestName ? `Dear ${guestName}, ` : "Hello, ";
    return `${greeting}just a warm reminder about ${title}. Whenever convenient, please let us know your attendance via your invitation link${url ? `: ${url}` : "."}`;
  }

  const greeting = guestName ? `សូមគោរពជម្រាបសួរ ${guestName} ` : "សូមគោរពជម្រាបសួរ ";
  return `${greeting}នេះជាការរំលឹកដោយគួរសមអំពី ${title}។ សូមមេត្តាចូលរួមបញ្ជាក់វត្តមានរបស់លោកអ្នកតាមរយៈតំណធៀបអញ្ជើញនេះ${url ? `៖ ${url}` : "។"}`;
}
