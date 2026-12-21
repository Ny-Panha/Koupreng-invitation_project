import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { safeCreativeAsset } from "../creativeDocument";
import { OLIVE_MEDIA } from "./oliveRoyaleModel";

export default function OliveFilm({ load, source, poster, title, scene, copy }) {
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState(null);
  const posterUrl = safeCreativeAsset(poster) || `${OLIVE_MEDIA}/ivory-silk.webp`;
  const video = useRef(null);
  const requested = request > 0 || scene > 0;
  const state = result?.request === request && result?.scene === scene && result?.load === load && result?.source === source ? result : null;
  const src = requested && !state?.failed ? state?.url || (!load ? source : "") : "";

  useEffect(() => {
    if (!requested || !load) return;
    const controller = new AbortController();
    let url;
    load(controller.signal).then(blob => {
      if (!controller.signal.aborted) {
        url = URL.createObjectURL(blob);
        setResult({ request, scene, load, source, url });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ request, scene, load, source, failed: true });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [load, request, requested, scene, source]);

  useEffect(() => {
    const element = video.current;
    if (!element || !src || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) element.pause();
    }, { threshold: .15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [src]);

  if (!load && !source) return null;
  return <div className="olive-film" data-preview-section="preWeddingVideo">
    <h2>{title}</h2>
    <div className="olive-film-frame">
      {src ? <video key={src} ref={video} controls muted playsInline preload="none" src={src} poster={posterUrl}
        aria-label={title} onError={() => setResult({ request, scene, load, source, failed: true })} />
        : <>
          <img src={posterUrl} alt="" loading="lazy" decoding="async" />
          <div className="olive-film-actions">
            {state?.failed && <p role="status">{copy("The film could not load.", "មិនអាចផ្ទុកវីដេអូបានទេ។")}</p>}
            <button type="button" className="olive-control" disabled={requested && !state?.failed}
              onClick={() => setRequest(value => value + 1)}><Play size={16} aria-hidden="true" />
              {state?.failed ? copy("Try again", "សាកល្បងម្ដងទៀត") : requested ? copy("Loading film…", "កំពុងផ្ទុកវីដេអូ…") : copy("Load film", "ផ្ទុកវីដេអូ")}
            </button>
          </div>
        </>}
    </div>
  </div>;
}
