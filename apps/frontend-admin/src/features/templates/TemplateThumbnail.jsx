import { useState } from "react";
import { USER_APP_URL } from "../../shared/config/runtime";

function thumbnailSource(value) {
  if (typeof value !== "string") return "";
  const source = value.trim();
  if (!source || source.includes("\\") || source.startsWith("//")) return "";
  if (/^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(source)) return source;
  try {
    const origin = window.location.origin;
    const url = new URL(source, origin);
    if (url.username || url.password || !["http:", "https:"].includes(url.protocol)) return "";
    return url.origin === origin || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

const CATEGORY_SWATCH = {
  TRADITIONAL: { bg: "#1C3A32", accent: "#C9A86A", label: "Royal Silk" },
  LUXURY: { bg: "#2B1E1A", accent: "#D4AF37", label: "Imperial Gold" },
  MODERN: { bg: "#1E292B", accent: "#B8A99A", label: "Atelier Modern" },
  MINIMALIST: { bg: "#EFEBE3", accent: "#6F5943", label: "Cotton Ivory", light: true },
  FLORAL: { bg: "#26362B", accent: "#D5B87B", label: "Botanical" },
};

export default function TemplateThumbnail({ src, alt, category = "TRADITIONAL", name = "" }) {
  const source =
    typeof src === "string" && /^\/(creative-assets|uploads)\/[a-z0-9/_\-.]+$/i.test(src)
      ? new URL(src, USER_APP_URL).href
      : thumbnailSource(src);
  const [failed, setFailed] = useState(false);

  if (!source || failed) {
    const palette = CATEGORY_SWATCH[String(category || "TRADITIONAL").toUpperCase()] || CATEGORY_SWATCH.TRADITIONAL;
    const ink = palette.light ? "#212520" : "#FAF7F0";
    const monogram = String(name || category || "K")
      .trim()
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden p-4"
        style={{ background: palette.bg, color: ink }}
      >
        <div
          className="flex h-full w-full max-w-[140px] flex-col items-center justify-center rounded-lg px-3 py-2 text-center"
          style={{ border: `1px solid ${palette.accent}55` }}
        >
          <span
            className="text-[9px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: palette.accent }}
          >
            {category || "TEMPLATE"}
          </span>
          <span
            className="my-1.5 text-lg font-semibold tracking-wide"
            style={{ fontFamily: "'Creative Cormorant Garamond', Georgia, serif" }}
          >
            {monogram}
          </span>
          <span className="h-[1px] w-8 opacity-60" style={{ background: palette.accent }} />
          <span className="mt-1.5 text-[10px] opacity-80 truncate max-w-full">
            {palette.label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={source}
      alt={alt || "Template Thumbnail"}
      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
      onError={() => setFailed(true)}
    />
  );
}
