import { useEffect, useState } from "react";
import { templateService } from "../api/templateService";
import { templateCatalogService } from "../api/templateCatalogApi";

function readCachedCatalog(lang) {
  if (typeof templateCatalogService?.peek !== "function") return null;
  const cached = templateCatalogService.peek(lang);
  return Array.isArray(cached) && cached.length > 0 ? cached : null;
}

export function usePublicTemplateCatalog(lang) {
  const initialCached = readCachedCatalog(lang);
  const [items, setItems] = useState(() => initialCached || []);
  const [status, setStatus] = useState(() => (initialCached ? "ready" : "loading"));
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const unsubscribe = typeof templateCatalogService?.subscribe === "function"
      ? templateCatalogService.subscribe(() => setRevision((value) => value + 1))
      : () => {};
    const revalidateOnFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (typeof templateCatalogService?.checkVersion === "function") {
        void templateCatalogService.checkVersion().catch(() => {});
      }
    };
    window.addEventListener("focus", revalidateOnFocus);
    document.addEventListener("visibilitychange", revalidateOnFocus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", revalidateOnFocus);
      document.removeEventListener("visibilitychange", revalidateOnFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const cached = revision === 0 ? readCachedCatalog(lang) : null;
    if (cached) {
      setItems(cached);
      setStatus("ready");
    } else {
      setStatus("loading");
    }
    templateService.listPublic({ force: revision > 0 }).then((result) => {
      if (!active) return;
      if (!Array.isArray(result)) throw new Error("Invalid template catalog");
      setItems(result);
      setStatus("ready");
    }).catch(() => {
      if (active && !cached) {
        setItems([]);
        setStatus("error");
      }
    });
    return () => { active = false; };
  }, [lang, revision]);

  return { items, status, retry: () => setRevision((value) => value + 1) };
}
