import { useEffect, useState } from "react";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import CreativeInvitation from "./CreativeInvitation";
import { readCreativeDocument } from "./creativeDocument";
import contract from "./contract-v1.json";

const labels = Object.fromEntries(contract.types.map(type => [type.id, type.label]));

export default function CreativeCanvas() {
  const [channel] = useState(readEmbeddedPreviewChannel);
  const [preview, setPreview] = useState(null);
  const [forceOpen, setForceOpen] = useState(false);

  useEffect(() => {
    if (!channel) return;
    const receive = event => {
      if (!isTrustedPreviewMessage(event, channel)) return;
      const { type, data, open } = event.data;
      if (type === "TOGGLE_GATE") setForceOpen(Boolean(open));
      if (type === "LIVE_PREVIEW_SYNC") {
        const document = readCreativeDocument(data.creativeDocument, { draft: true });
        if (document) setPreview({ ...data, creativeDocument: document });
      }
      if (type === "SCROLL_TO_SECTION" && /^[a-z][a-z0-9_-]{0,63}$/i.test(event.data.blockId || "")) {
        document.getElementById(`design-${event.data.blockId}`)?.scrollIntoView({ block: "nearest" });
      }
    };
    window.addEventListener("message", receive);
    postPreviewMessage({ type: "PREVIEW_READY" }, channel);
    return () => window.removeEventListener("message", receive);
  }, [channel]);

  if (!channel) return <main><p>Preview session unavailable.</p></main>;
  if (!preview) return <main aria-busy="true" />;
  const host = preview.creativeHostPreview === true;
  return <CreativeInvitation key={preview.creativePreviewKey || "canvas"} document={preview.creativeDocument}
    content={host ? { ...preview, hasHostContent: true } : undefined} premium={host && preview.creativePremium === true}
    demo={!host} language={String(preview.languageMode).toUpperCase() === "EN" ? "en" : "km"}
    editor={!host && preview.creativeEdit === true} selected={preview.creativeSelected} forceOpen={forceOpen}
    replay={Number.isSafeInteger(preview.creativeReplay) ? preview.creativeReplay : 0} labels={labels}
    onSelect={elementId => postPreviewMessage({ type: "SELECT_TARGET_ELEMENT", elementId }, channel)} />;
}
