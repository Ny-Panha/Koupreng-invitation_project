import { useState } from "react";
import { ImageOff } from "lucide-react";

export default function LandingPhoto({ src, srcSet, sizes, alt, priority = false }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="kp-photo-fallback" role="img" aria-label={alt}>
        <ImageOff size={32} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      width="960"
      height="1440"
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      onError={() => setFailed(true)}
    />
  );
}
