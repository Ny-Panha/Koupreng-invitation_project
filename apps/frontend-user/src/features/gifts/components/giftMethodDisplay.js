import {
  IoCardOutline,
  IoCashOutline,
  IoPhonePortraitOutline,
  IoSwapHorizontalOutline,
} from "react-icons/io5";

const METHOD_MAP = {
  CASH: {
    en: "Cash",
    km: "សាច់ប្រាក់",
    bg: "var(--ui-theme-success-soft, #dcfce7)",
    color: "var(--ui-theme-success, #15803d)",
    Icon: IoCashOutline,
  },
  "សាច់ប្រាក់": {
    en: "Cash",
    km: "សាច់ប្រាក់",
    bg: "var(--ui-theme-success-soft, #dcfce7)",
    color: "var(--ui-theme-success, #15803d)",
    Icon: IoCashOutline,
  },
  BAKONG_QR: {
    en: "Bakong QR",
    km: "Bakong QR",
    bg: "var(--ui-theme-info-soft, #e0f2fe)",
    color: "var(--ui-theme-info, #0369a1)",
    Icon: IoPhonePortraitOutline,
  },
  KHQR: {
    en: "Bakong QR",
    km: "Bakong QR",
    bg: "var(--ui-theme-info-soft, #e0f2fe)",
    color: "var(--ui-theme-info, #0369a1)",
    Icon: IoPhonePortraitOutline,
  },
  ABA: {
    en: "ABA",
    km: "ABA",
    bg: "var(--ui-theme-warning-soft, #fef3c7)",
    color: "var(--ui-theme-warning, #b45309)",
    Icon: IoCardOutline,
  },
  BANK_TRANSFER: {
    en: "Bank Transfer",
    km: "ផ្ទេរប្រាក់តាមធនាគារ",
    bg: "var(--ui-theme-info-soft, #e0f2fe)",
    color: "var(--ui-theme-info, #0369a1)",
    Icon: IoSwapHorizontalOutline,
  },
  WING: {
    en: "Wing",
    km: "Wing",
    bg: "var(--ui-theme-info-soft, #e0f2fe)",
    color: "var(--ui-theme-info, #0369a1)",
    Icon: IoPhonePortraitOutline,
  },
  ACLEDA: {
    en: "ACLEDA",
    km: "ACLEDA",
    bg: "var(--ui-theme-warning-soft, #fef3c7)",
    color: "var(--ui-theme-warning, #b45309)",
    Icon: IoCardOutline,
  },
};

function normalizeMethodKey(method) {
  const raw = String(method || "").trim();
  if (!raw) return "";
  if (raw === "សាច់ប្រាក់") return "សាច់ប្រាក់";
  const normalized = raw.toUpperCase().replace(/[\s-]+/g, "_");
  if (normalized === "BAKONG" || normalized === "BAKONG_QR") return "BAKONG_QR";
  return normalized;
}

export function formatGiftMethod(method, lang = "en") {
  const raw = String(method || "").trim();
  if (!raw) return lang === "en" ? "—" : "—";
  const key = normalizeMethodKey(raw);
  const entry = METHOD_MAP[key];
  if (entry) return lang === "en" ? entry.en : entry.km;
  if (raw.includes("_")) {
    return raw
      .toLowerCase()
      .split("_")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  return raw;
}

export function getGiftMethodStyle(method) {
  const key = normalizeMethodKey(method);
  return METHOD_MAP[key] || METHOD_MAP.BAKONG_QR;
}
