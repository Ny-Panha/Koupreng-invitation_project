import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import { usePreviewFocusListener } from "../../invitations/studio/usePreviewFocusListener";
import CreativeInvitation from "./CreativeInvitation";
import { isMatchaPresentation, readCreativeDocument } from "./creativeDocument";
import { isOlivePresentation } from "./olive/oliveRoyaleModel";
import { mediaService } from "@/features/invitations/api/mediaApi";
import { draftToTemplate } from "../../wedding-builder/utils/draftToTemplate";
import contract from "./contract-v1.json";

const labels = Object.fromEntries(contract.types.map(type => [type.id, type.label]));
const TemplateExperience = lazy(() => import("../experience/TemplateExperience"));
const nativeSection = "[data-section-key], [data-kc-section], [data-tx-section]";

function nativeSectionKey(element) {
  const key = element.dataset.sectionKey || element.dataset.kcSection || element.dataset.txSection;
  return key === "venue" ? "map" : key;
}

function NativeCanvas({ preview, channel, forceOpen }) {
  const root = useRef(null);
  const { creativeDocument: design, creativeEdit, creativeSelected } = preview;
  const allowed = contract.nativeRenderers[design.nativeRenderer];
  useEffect(() => {
    if (!creativeEdit || !allowed.includes(creativeSelected)) return;
    const wrapper = root.current;
    let previous;
    const update = () => {
      const target = [...wrapper.querySelectorAll(nativeSection)].find(element => nativeSectionKey(element) === creativeSelected);
      if (target === previous) return;
      previous?.removeAttribute("data-native-selected");
      target?.setAttribute("data-native-selected", "");
      target?.scrollIntoView({ block: "nearest" });
      previous = target;
    };
    const observer = new MutationObserver(update);
    observer.observe(wrapper, { childList: true, subtree: true });
    update();
    return () => {
      observer.disconnect();
      previous?.removeAttribute("data-native-selected");
    };
  }, [allowed, creativeEdit, creativeSelected]);

  return <div ref={root} className="ci-native-canvas" onClick={event => {
    if (!creativeEdit || event.target.closest("button, a, input, select, textarea, summary")) return;
    const section = event.target.closest(nativeSection);
    if (section && allowed.includes(nativeSectionKey(section))) {
      postPreviewMessage({ type: "SELECT_TARGET_ELEMENT", elementId: nativeSectionKey(section) }, channel);
    }
  }}>
    <Suspense fallback={<main aria-busy="true" />}>
      <TemplateExperience key={`${preview.creativePreviewKey}:${preview.creativeReplay}:${forceOpen}`}
        tpl={{ languageMode: preview.languageMode }} nativeDraft={design} previewChannel={false}
        preview previewStartClosed={!forceOpen} showBreadcrumb={false} showActions={false} showStickyCta={false} />
    </Suspense>
  </div>;
}

export default function CreativeCanvas() {
  const [channel] = useState(readEmbeddedPreviewChannel);
  const [preview, setPreview] = useState(null);
  const [forceOpen, setForceOpen] = useState(false);
  const [videoScene, setVideoScene] = useState(0);
  const videoId = preview?.preWeddingVideo?.videoMediaId;
  const ownerEventId = preview?.previewEventId;
  const loadVideo = useCallback(signal => mediaService.ownerCinematicContent(ownerEventId, videoId, signal), [ownerEventId, videoId]);

  usePreviewFocusListener(channel, shouldOpen => setForceOpen(Boolean(shouldOpen)));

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
      if (type === "PREVIEW_SCENE" && preview?.creativeHostPreview && (isMatchaPresentation(preview.creativeDocument) || isOlivePresentation(preview.creativeDocument))) {
        const scene = event.data.data.scene;
        setForceOpen(scene !== "entrance");
        setVideoScene(value => scene === "video" ? value + 1 : 0);
      }
      if (type === "LIVE_PREVIEW_SYNC") {
        const document = readCreativeDocument(data.creativeDocument, { draft: true });
        if (document) {
          setPreview({ ...data, creativeDocument: document });
          if (typeof data.creativeForceOpen === "boolean") setForceOpen(data.creativeForceOpen);
        }
      }
      if (type === "SCROLL_TO_SECTION" && /^[a-z][a-z0-9_-]{0,63}$/i.test(event.data.blockId || "")) {
        if (preview?.creativeEdit && preview.creativeDocument.nativeRenderer) {
          const target = [...document.querySelectorAll(`.ci-native-canvas :is(${nativeSection})`)]
            .find(element => nativeSectionKey(element) === event.data.blockId);
          if (!target) setForceOpen(true);
          return;
        }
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
  if (preview.creativeDocument.nativeRenderer && host) {
    const result = draftToTemplate({ ...preview, templateCode: preview.creativeDocument.nativeRenderer }, preview.gallery);
    if (!result) return null;
    return <Suspense fallback={<main aria-busy="true" />}>
      <TemplateExperience key={`${preview.creativePreviewKey}:${forceOpen}`} {...result}
        previewChannel={false} preview previewStartClosed={!forceOpen} showBreadcrumb={false} showActions={false} showStickyCta={false} />
    </Suspense>;
  }
  if (preview.creativeDocument.nativeRenderer) {
    return <NativeCanvas preview={preview} channel={channel} forceOpen={forceOpen} />;
  }
  const stressDemo = !host && preview.creativeDemoContent ? preview.creativeDemoContent : undefined;
  const matcha = isMatchaPresentation(preview.creativeDocument);
  const olive = isOlivePresentation(preview.creativeDocument);
  const authorizedVideo = (matcha || olive) && host && preview.previewVideoEntitled && preview.preWeddingVideo?.enabled && videoId && /^[1-9]\d*$/.test(String(ownerEventId));
  return <CreativeInvitation key={matcha || olive && host ? `${preview.creativePreviewKey || "canvas"}:${forceOpen}` : preview.creativePreviewKey || "canvas"} document={preview.creativeDocument}
    content={host ? { ...preview, hasHostContent: true } : stressDemo} premium={host && preview.creativePremium === true}
    demo={!host && !stressDemo} language={String(preview.languageMode || "KH").toLowerCase()}
    editor={!host && preview.creativeEdit === true} selected={preview.creativeSelected} forceOpen={forceOpen}
    stage={preview.creativeStage} openingSeek={!host && preview.creativeEdit === true && Number.isFinite(preview.creativeOpeningSeek) ? preview.creativeOpeningSeek : undefined}
    sampleMedia={!host} palaceSeek={!host && preview.creativeEdit === true && Number.isFinite(preview.creativePalaceSeek)
      ? Math.max(0, Math.min(preview.creativeDocument.opening?.duration ?? 8000, preview.creativePalaceSeek)) : undefined}
    loadMatchaVideo={matcha && authorizedVideo ? loadVideo : undefined} matchaVideoScene={videoScene}
    loadOliveVideo={olive && authorizedVideo ? loadVideo : undefined} oliveVideoScene={videoScene} preview={olive}
    replay={Number.isSafeInteger(preview.creativeReplay) ? preview.creativeReplay : 0} labels={labels}
    onSelect={elementId => postPreviewMessage({ type: "SELECT_TARGET_ELEMENT", elementId }, channel)} />;
}
