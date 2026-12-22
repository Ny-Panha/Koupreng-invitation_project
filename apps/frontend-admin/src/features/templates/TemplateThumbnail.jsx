import { useEffect, useState } from "react";
import {
  getCachedPreviewManifest,
  loadPreviewManifest,
  lookupManifestPoster,
  resolveThumbnailUrl,
} from "./templateThumbnailUtils";

const CATEGORY_SWATCH = {
  TRADITIONAL: { bg: "#1C3A32", accent: "#C9A86A", label: "Royal Silk" },
  LUXURY: { bg: "#2B1E1A", accent: "#D4AF37", label: "Imperial Gold" },
  MODERN: { bg: "#1E292B", accent: "#B8A99A", label: "Atelier Modern" },
  MINIMALIST: { bg: "#EFEBE3", accent: "#6F5943", label: "Cotton Ivory", light: true },
  FLORAL: { bg: "#26362B", accent: "#D5B87B", label: "Botanical" },
};

export default function TemplateThumbnail({
  src,
  alt,
  category = "TRADITIONAL",
  name = "",
  templateCode = "",
  slug = "",
  lang = "km",
}) {
  const hasTemplateKey = Boolean(String(templateCode || "").trim() || String(slug || "").trim());
  const [manifestIndex, setManifestIndex] = useState(() => getCachedPreviewManifest());
  const [failedState, setFailedState] = useState({ key: "", urls: [] });

  useEffect(() => {
    if (!hasTemplateKey || manifestIndex) return undefined;
    let active = true;
    loadPreviewManifest().then((loaded) => {
      if (active) setManifestIndex(loaded);
    });
    return () => {
      active = false;
    };
  }, [hasTemplateKey, manifestIndex]);

  const manifestPoster = hasTemplateKey
    ? lookupManifestPoster(manifestIndex, { templateCode, slug, lang })
    : "";
  const directSource = resolveThumbnailUrl(src);
  const candidates = [];
  if (manifestPoster) candidates.push(manifestPoster);
  if (directSource && directSource !== manifestPoster) candidates.push(directSource);

  const candidatesKey = candidates.join("\n");
  const failedUrls = failedState.key === candidatesKey ? failedState.urls : [];
  const source = candidates.find((url) => !failedUrls.includes(url)) || "";

  if (!source) {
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
      onError={() =>
        setFailedState((current) => {
          const prev = current.key === candidatesKey ? current.urls : [];
          return prev.includes(source) ? current : { key: candidatesKey, urls: [...prev, source] };
        })
      }
    />
  );
}
