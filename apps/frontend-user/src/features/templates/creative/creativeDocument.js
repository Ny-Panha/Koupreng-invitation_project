import contract from "./contract-v1.json";
import { safeIntroMedia } from "../shared/cinematicIntro";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const fields = (value, allowed) => record(value) && Object.keys(value).every(key => allowed.includes(key));
const definitions = new Map(contract.types.map(definition => [definition.id, definition]));
const text = (value, limit) => typeof value === "string" && value.length <= limit;
const within = (value, min, max) => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const assetKinds = ["image", "video", "audio"];
const builtInAssets = new Map(contract.assets.map(asset => [asset.url, { ...asset, kind: asset.kind || "image" }]));
const options = { font: contract.fonts, binding: contract.bindings };
const openingRules = { enabled: "boolean", style: contract.openingStyles, title: "text", titleKm: "text",
  label: "text", labelKm: "text", duration: [0, 8000], delay: [0, 4000], stagger: [0, 1000],
  easing: contract.openingEasings, coverExit: contract.openingCoverExits,
  contentEntrance: contract.openingContentEntrances, particleEffect: contract.openingParticles,
  reducedMotionFallback: ["instant", "fade"], artwork: "image", gateArtwork: "image",
  audioUrl: "audio", audioOnOpen: "boolean" };
export const PALACE_OPENING = "palace-editorial";
export const MATCHA_OPENING = "matcha-silk";

export function isMatchaPresentation(document) {
  return document?.opening?.style === MATCHA_OPENING;
}
const COVER_COMPONENT_TYPES = new Set(["ORNATE_COVER", "HERO_COVER", "PALACE_STAGE", "PALACE_LAYER", "PALACE_MONOGRAM", "MONOGRAM", "TITLE_LOCKUP"]);

export function resolveNodeStage(node) {
  if (node?.stage === "cover" || node?.stage === "content") return node.stage;
  return COVER_COMPONENT_TYPES.has(node?.type) ? "cover" : "content";
}

export function buildExperienceFlow(document) {
  const components = Array.isArray(document?.components) ? document.components : [];
  const coverComponents = components.filter(node => resolveNodeStage(node) === "cover");
  const contentComponents = components.filter(node => resolveNodeStage(node) === "content");
  return {
    activeStage: document?.experience?.activeStage || "cover",
    flow: [
      { id: "cover", type: "COVER", order: 0, count: coverComponents.length },
      { id: "opening", type: "OPENING_TRANSITION", order: 1, enabled: document?.opening?.enabled === true },
      { id: "content", type: "INVITATION_CONTENT", order: 2, count: contentComponents.length },
    ],
  };
}

export function creativeAssetInfo(url) {
  return builtInAssets.get(url);
}

export function localizedCreativeText(props, english, key = "text") {
  const km = props[`${key}Km`];
  return english ? props[key] || km : km || props[key];
}

export function isBotanicalPresentation(document) {
  return document?.opening?.style === "botanical-cinematic" && creativeComponents(document.components)
    .some(node => node.type === "ORNATE_COVER" && node.props.scalloped === true);
}

export function palaceOpeningTiming(duration, settings = {}) {
  const fraction = (key, fallback) => ((settings[key] ?? fallback) * duration) / 100;
  const doorStart = fraction("doorStart", 18);
  const doorEnd = fraction("doorEnd", 42);
  const nameStart = Math.max(doorEnd - 80, fraction("nameStart", 43));
  const nameEnd = Math.max(nameStart + duration * .105, fraction("nameHold", 71));
  const fade = Math.min(1000, duration * .18);
  const handoff = Math.max(0, Math.min(nameEnd + 130, duration - fade));
  return { doorStart, doorEnd, nameStart, nameEnd, fade, handoff };
}

export function isPalacePresentation(document) {
  return document?.opening?.style === PALACE_OPENING;
}

export function safeCreativeAsset(value) {
  if (typeof value !== "string" || value.length > 1000 || /[\\\s]/.test(value)) return "";
  const url = safeIntroMedia(value);
  return builtInAssets.has(url) || /^\/uploads\/[a-z0-9/_\-.]+$/i.test(url) || /^\/music\/[a-z0-9/_\-.%]+\.(mp3|wav|ogg|m4a)$/i.test(url) || /^https:\/\//i.test(url) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/uploads\//i.test(url) ? url : "";
}

function valid(value, rule, allowDemo = false) {
  if (Array.isArray(rule)) return typeof rule[0] === "number" ? within(value, ...rule) : rule.includes(value);
  if (Object.hasOwn(options, rule)) return options[rule].includes(value);
  if (rule === "boolean") return typeof value === "boolean";
  if (rule === "color") return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  if (rule === "text" || rule === "longText") return text(value, rule === "text" ? 240 : 2400);
  if (!assetKinds.includes(rule) || !safeCreativeAsset(value)) return false;
  const builtIn = builtInAssets.get(value);
  if (builtIn) {
    if (builtIn.kind !== rule) return false;
    return rule !== "image" || allowDemo || builtIn.demoOnly !== true;
  }
  if (rule === "image" && /^\/music\//i.test(value)) return false;
  return true;
}

const validStyle = value => record(value) && Object.entries(value)
  .every(([key, entry]) => Object.hasOwn(contract.styles, key) && valid(entry, contract.styles[key]));
const validMotion = motion => fields(motion, ["preset", "duration", "delay", "trigger", "easing"]) &&
  contract.motions.includes(motion.preset) && (motion.duration === undefined || within(motion.duration, 100, 3000)) &&
  (motion.delay === undefined || within(motion.delay, 0, 8000)) &&
  (motion.trigger === undefined || ["enter", "scroll", "open"].includes(motion.trigger)) &&
  (motion.easing === undefined || ["ease", "ease-out", "ease-in-out", "linear"].includes(motion.easing));

export function readCreativeDocument(source, { draft = false } = {}) {
  let document;
  try {
    if (typeof source === "string" && source.length > contract.limits.bytes) return null;
    document = typeof source === "string" ? JSON.parse(source) : source;
  } catch {
    return null;
  }
    if (isMatchaPresentation(document) && document.opening.artwork === "/templates/angkor-matcha-silk/paper.webp") {
      document = { ...document, opening: { ...document.opening,
        artwork: "/templates/angkor-matcha-silk/cinematic-paper.webp",
        ...(document.opening.gateArtwork === "/templates/angkor-matcha-silk/curtain.webp" && { gateArtwork: "/templates/angkor-matcha-silk/cinematic-curtain-left.webp" }),
        ...(document.opening.duration === 4000 && { duration: 10500 }),
      } };
    }
  if (!fields(document, ["schemaVersion", "rendererMode", "theme", "components", "opening", "host", "navigation", "nativeRenderer", "nativeVisibility", "experience"]) ||
      document.schemaVersion !== contract.schemaVersion || document.rendererMode !== contract.rendererMode ||
      !fields(document.theme, ["background", "color", "accent", "font"]) ||
      !Object.entries(document.theme).every(([key, value]) => valid(value, key === "font" ? "font" : "color")) ||
      !Array.isArray(document.components) || (!draft && !document.nativeRenderer && !document.components.length) ||
      (document.navigation !== undefined && typeof document.navigation !== "boolean")) return null;
  if (document.experience !== undefined) {
    if (!fields(document.experience, ["activeStage", "flow"])) return null;
    if (document.experience.activeStage !== undefined && !(contract.stages || ["cover", "opening", "content"]).includes(document.experience.activeStage)) return null;
    if (document.experience.flow !== undefined) {
      if (!Array.isArray(document.experience.flow) || document.experience.flow.length > 3) return null;
      const seenStages = new Set();
      for (const stage of document.experience.flow) {
        if (!fields(stage, ["id", "type", "order"]) ||
            !(contract.stages || ["cover", "opening", "content"]).includes(stage.id) ||
            seenStages.has(stage.id) ||
            !["COVER", "OPENING_TRANSITION", "INVITATION_CONTENT"].includes(stage.type) ||
            !within(stage.order, 0, 2)) return null;
        seenStages.add(stage.id);
      }
    }
  }
  if (document.nativeRenderer !== undefined && (typeof document.nativeRenderer !== "string" ||
      !Object.hasOwn(contract.nativeRenderers, document.nativeRenderer))) return null;
  if (document.nativeVisibility !== undefined && (!document.nativeRenderer ||
      !fields(document.nativeVisibility, contract.nativeRenderers[document.nativeRenderer]) ||
      !Object.values(document.nativeVisibility).every(value => typeof value === "boolean"))) return null;
  if (document.opening !== undefined && (!fields(document.opening, Object.keys(openingRules)) ||
      !Object.entries(document.opening).every(([key, value]) => valid(value,
        key === "duration" && document.opening.style === "botanical-cinematic" ? [0, 30000] :
          key === "duration" && document.opening.style === "matcha-silk" ? [0, 15000] : openingRules[key])))) return null;
  if (document.host !== undefined && (!fields(document.host, contract.hostPermissions) ||
      !Object.values(document.host).every(value => typeof value === "boolean"))) return null;

  const seen = new Set();
  const validNode = (node, depth) => {
    if (!fields(node, ["id", "type", "props", "style", "responsive", "motion", "children", "hostCanHide", "stage"]) ||
        !/^[a-z][a-z0-9_-]{0,63}$/i.test(node.id || "") || typeof node.id !== "string" ||
        (node.stage !== undefined && !["cover", "content"].includes(node.stage)) ||
        ["__proto__", "prototype", "constructor"].includes(node.id) || seen.has(node.id) ||
        seen.size >= contract.limits.components || depth > contract.limits.depth) return false;
    seen.add(node.id);
    const definition = definitions.get(node.type);
    if (!definition || !fields(node.props, Object.keys(definition.fields)) ||
        !Object.entries(node.props).every(([key, value]) => valid(value, definition.fields[key], node.type === "GALLERY")) ||
        (node.hostCanHide !== undefined && typeof node.hostCanHide !== "boolean") ||
        (node.style !== undefined && !validStyle(node.style)) ||
        (node.responsive !== undefined && (!fields(node.responsive, contract.responsive) ||
            !Object.values(node.responsive).every(validStyle))) ||
        (node.motion !== undefined && !validMotion(node.motion))) return false;
    if (!draft && !document.nativeRenderer && (
      (["CUSTOM_IMAGE", "VIDEO", "AUDIO"].includes(node.type) && !node.props.asset && !node.props.coverPhoto) ||
      (node.type === "CUSTOM_IMAGE" && !node.props.alt?.trim()) ||
      (["HEADING", "CUSTOM_TEXT", "CLOSING"].includes(node.type) &&
        !node.props.binding && !node.props.text?.trim() && !node.props.textKm?.trim())
    )) return false;
    return node.children === undefined || (definition.children && Array.isArray(node.children) &&
      node.children.every(child => validNode(child, depth + 1)));
  };
  if (!document.components.every(node => validNode(node, 1)) ||
      new TextEncoder().encode(JSON.stringify(document)).length > contract.limits.bytes) return null;
  return document;
}

export function creativeTemplateFromInvitation(invitation) {
  if (invitation?.creativeVersionId == null) return null;
  const code = invitation.templateCode || invitation.templateId;
  return {
    id: code, code, slug: code, backendId: invitation.backendTemplateId || invitation.templateId,
    name: invitation.templateName || invitation.title,
    creativeVersionId: invitation.creativeVersionId, creativeDocument: invitation.creativeDocument,
    premium: Boolean(invitation.creativePremium), isPremium: Boolean(invitation.creativePremium),
  };
}

export function creativeComponents(nodes = []) {
  return nodes.flatMap(node => [node, ...creativeComponents(node.children)]);
}

export function compatibleCreativeOverrides(document, overrides, premium) {
  if (!premium || !record(overrides)) return {};
  const host = document.host || {};
  return {
    ...(host.accent && valid(overrides.accent, "color") ? { accent: overrides.accent } : {}),
    ...(host.accent && isMatchaPresentation(document) && ["sbai", "floral", "minimal"].includes(overrides.border) ? { border: overrides.border } : {}),
    ...(host.font && contract.fonts.includes(overrides.font) ? { font: overrides.font } : {}),
    ...(host.motion && typeof overrides.motion === "boolean" ? { motion: overrides.motion } : {}),
    ...(host.visibility && Array.isArray(overrides.hidden) ? {
      hidden: creativeComponents(document.components).filter(node => node.hostCanHide && overrides.hidden.includes(node.id)).map(node => node.id),
    } : {}),
  };
}
