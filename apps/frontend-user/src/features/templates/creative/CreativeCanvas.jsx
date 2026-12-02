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
      if (type === "MEASURE_CREATIVE_SELECTION" && preview?.creativeEdit === true && !preview.creativeHostPreview) {
        const element = document.getElementById(`design-${event.data.elementId}`);
        if (element) {
          const { width, height } = element.getBoundingClientRect();
          postPreviewMessage({ type: "CREATIVE_SELECTION_SIZE", elementId: event.data.elementId, width, height }, channel);
        }
      }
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
    if (!preview) postPreviewMessage({ type: "PREVIEW_READY" }, channel);
    return () => window.removeEventListener("message", receive);
  }, [channel, preview]);

  if (!channel) return <main><p>Preview session unavailable.</p></main>;
  if (!preview) return <main aria-busy="true" />;
  const host = preview.creativeHostPreview === true;
  const stressDemo = !host && preview.creativeDemoContent ? preview.creativeDemoContent : undefined;
  return <CreativeInvitation key={preview.creativePreviewKey || "canvas"} document={preview.creativeDocument}
    content={host ? { ...preview, hasHostContent: true } : stressDemo} premium={host && preview.creativePremium === true}
    demo={!host && !stressDemo} language={String(preview.languageMode).toUpperCase() === "EN" ? "en" : "km"}
    editor={!host && preview.creativeEdit === true} selected={preview.creativeSelected} forceOpen={forceOpen}
    replay={Number.isSafeInteger(preview.creativeReplay) ? preview.creativeReplay : 0} labels={labels}
    onSelect={elementId => postPreviewMessage({ type: "SELECT_TARGET_ELEMENT", elementId }, channel)} />;
}
