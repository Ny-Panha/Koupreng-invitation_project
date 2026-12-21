import { templateCapabilities } from '../../templates/registry/templateCapabilities';
import { resolveTemplateRenderer, templateRegistry } from '../../templates/registry/templateRegistry';
import { getLocalizedTemplateFormFlow } from '../config/templateFormFlowConfig';

// The renderer contract is shared by all aliases of a layout. Visibility in
// one invitation (enabledSections) is separate from support in that renderer.
const overrides = new Map([
  [templateRegistry['khmer-floral-gold'], { backgroundImage: false }],
  [templateRegistry['royal-garden-cinematic'], { backgroundImage: true }],
  [templateRegistry['khmer-celestial'], { couplePhoto: false }],
  [templateRegistry['silk-heritage'], { couplePhoto: false }],
  [templateRegistry['the-digital-yes-wedding'], { couplePhoto: false }],
  [templateRegistry['emerald-canva-luxe-wedding'], { couplePhoto: false, illustratedMap: false }],
  [templateRegistry['withjoy-modern-portal'], { couplePhoto: false, coverBackgroundImage: false }],
  [templateRegistry['bliss-editorial-wedding'], { couplePhoto: false, family: false, coverBackgroundImage: false }],
  [templateRegistry['khmer-golden-canva-inspired-wedding'], { couplePhoto: false, closing: true }],
  [templateRegistry['template-boilerplate'], {
    closing: false, couplePhoto: false, coverBackgroundImage: false, story: true,
    schedule: true, programDays: true, programStyles: true, countdown: true, saveTheDate: true, calendar: true,
  }],
]);

export function getStudioTemplateProfile(template, { eventType = 'WEDDING', language = 'km', premiumAllowed = true } = {}) {
  const resolution = resolveTemplateRenderer(template);
  if (resolution.creative) {
    const components = creativeComponents(resolution.creative.components);
    const types = new Set(components.map(node => node.type));
    const features = { cover: types.has("HERO_COVER") || types.has("ORNATE_COVER") || types.has("CUSTOM_IMAGE"), schedule: types.has("SCHEDULE"),
      venue: types.has("MAP"), gallery: types.has("GALLERY"), khqr: types.has("BANK_QR"), countdown: types.has("COUNTDOWN"),
      family: eventType === "WEDDING" && types.has("FAMILY"), story: types.has("STORY"), dressCode: types.has("DRESS_CODE"),
      wishes: true, memories: true, menu: true, closing: true };
    const botanicalMusic = resolution.creative.opening?.style === "botanical-cinematic" &&
      components.some(node => node.type === "ORNATE_COVER" && node.props.scalloped);
    const palace = resolution.creative.opening?.style === "palace-editorial";
    const matcha = isMatchaPresentation(resolution.creative);
    const olive = isOlivePresentation(resolution.creative);
    const palaceMusic = palace && components.some(node => node.type === "PALACE_STAGE" && node.props.musicEnabled !== false);
    if (botanicalMusic || palaceMusic) features.music = true;
    if (matcha || olive) {
      if (matcha) features.music = true;
      features.monogram = true;
      features.invitation = true;
      features.sectionOrdering = true;
    }
    if (palace) {
      features.cover ||= resolution.creative.opening.enabled;
      features.invitation = components.some(node => node.id === "palace-wording" && node.type === "CUSTOM_TEXT");
      features.closing = types.has("CLOSING");
    }
    const advanced = template.premium === true && premiumAllowed;
    const hasAdvanced = advanced && Object.values(resolution.creative.host || {}).includes(true);
    const flow = getLocalizedTemplateFormFlow(template, language);
    return { ...flow, features, creativeDocument: resolution.creative, botanicalMusic, palaceMusic, matcha, olive,
      ...(matcha || olive ? { hasCoverImage: true } : {}),
      ...(palace && resolution.creative.opening.enabled ? { palaceOpeningPhoto: true, hasCoverImage: true } : {}),
      mode: advanced ? "advanced" : "simple",
      sectionOrder: ["eventInfo", "languageMode", ...Object.keys(features).filter(key => features[key]), "menu",
        ...((palace || matcha || olive) && advanced ? ["palaceNames"] : []),
        ...(matcha ? ["preWeddingVideo", "rsvpSettings", "seating"] : []),
        ...(olive && types.has("EVENT_FILM") ? ["preWeddingVideo"] : []),
        ...(olive && types.has("RSVP") ? ["rsvpSettings", "seating"] : []),
        ...(hasAdvanced ? ["appearance"] : [])] };
  }
  const renderer = resolution.component;
  const nativeCode = resolution.native?.nativeRenderer;
  const source = nativeCode ? { ...template, id: nativeCode, code: nativeCode, slug: nativeCode } : template;
  const essential = !renderer && resolution.id === 'event-essential';
  const features = {
    ...templateCapabilities(source),
    ...(essential ? {
      family: false, closing: false, couplePhoto: false, gallery: false, music: false, khqr: false,
      story: false, dressCode: false, party: false, faq: false, coverBackgroundImage: false,
      coverDecoration: false, messageTitle: false, sketchMap: false,
    } : overrides.get(renderer)),
  };
  const flowKey = renderer === templateRegistry['khmer-floral-gold'] ? 'khmer-floral-gold'
    : renderer === templateRegistry['khmer-celestial'] ? 'khmer-celestial' : source;
  const flow = getLocalizedTemplateFormFlow(flowKey, language);
  if (!resolution.available) return { ...flow, features: {}, sectionOrder: ['eventInfo', 'languageMode'] };
  const sectionOrder = flow.sectionOrder.filter(section => features[section] !== false && (section !== 'story' || eventType === 'WEDDING'));
  return {
    ...flow,
    features,
    hasCoverBackgroundImage: features.coverBackgroundImage ?? flow.hasCoverBackgroundImage,
    hasBackgroundImage: features.backgroundImage ?? flow.hasBackgroundImage,
    sectionOrder: [
      'eventInfo',
      ...sectionOrder.flatMap(section => section === 'cover' && features.typography ? [section, 'appearance'] : [section]),
      ...((features.dateStyles || features.programStyles || features.coverStyles) ? ['invitationStyles'] : []),
      ...(features.cinematicIntro ? ['cinematicIntro'] : []),
      ...(features.music !== false ? ['music'] : []),
      // CinematicOpeningProvider wraps the registered invitation renderers.
      ...(features.preWeddingVideo !== false ? ['preWeddingVideo'] : []),
      ...(sectionOrder.includes('menu') ? [] : ['menu']),
      ...(features.rsvp !== false ? ['rsvpSettings', 'seating'] : []),
      ...(features.wishes ? ['wishes'] : []),
      ...(features.memories ? ['memories'] : []),
    ],
  };
}

export function studioEnabledSections(form, profile) {
  const supports = section => profile.sectionOrder.includes(section);
  const authored = form.studioSectionVisibility || {};
  return {
    ...authored,
    countdown: supports('countdown') && form.showCountdown !== false,
    story: supports('story') && form.showStory !== false,
    party: supports('party') && form.showParty !== false,
    dressCode: supports('dressCode') && form.showDressCode !== false,
    faq: supports('faq') && form.showFaq !== false,
    schedule: supports('schedule') && form.showSchedule !== false,
    map: authored.map !== false,
    gallery: supports('gallery') && authored.gallery !== false,
    gift: supports('khqr') && Boolean(form.khqrDollar?.qrUrl || form.khqrDollar?.accountNumber
      || form.khqrRiel?.qrUrl || form.khqrRiel?.accountNumber || form.gift?.length),
    rsvp: authored.rsvp !== false,
    menu: authored.menu !== false,
    wishes: authored.wishes !== false,
    memories: authored.memories !== false,
    closing: true,
    music: supports('music') && form.musicTrackId !== 'none' && Boolean(form.musicUrl || profile.botanicalMusic || profile.palaceMusic),
  };
}

const LOOK_FIELDS = ['theme', 'fontFamily', 'layoutStyles', 'openingStyle', 'frontColor', 'bottomColor', 'backgroundColor'];

export function switchStudioTemplate(form, template, preset) {
  const code = template.code || template.slug || String(template.id);
  const stored = form.studioTemplateLooks || {};
  const looks = { ...stored, [form.templateId]: Object.fromEntries(LOOK_FIELDS.map(field => [field, form[field]])) };
  const restored = Object.hasOwn(looks, code) ? looks[code] : {};
  const cover = preset.coverImage || template.phoneCoverImage || template.mainImage || '';
  const uploaded = form.uploadedCoverUrl || '';
  const decorative = ['silk-heritage', 'cover-khmer-golden-wedding'].includes(code);
  const next = {
    ...form,
    templateId: code,
    templateCode: code,
    creativeVersionId: template.creativeVersionId ?? null,
    creativeDocument: template.creativeDocument ?? null,
    creativePremium: template.premium === true,
    backendTemplateId: template.backendId,
    creativeOverrides: null,
    presetId: preset.presetId || template.presetId || '',
    templateDefaultCover: cover,
    templateDefaultCoverBg: preset.coverBackgroundImage || template.coverBackgroundImage || '',
    templateDefaultBackground: preset.backgroundImage || template.backgroundImage || (code.includes('celestial') ? '/invitations/khmer-celestial/botanical-frame.jpg' : ''),
    theme: template.theme || preset.theme || template.presetId || '',
    fontFamily: template.fontFamily || preset.fontFamily || '',
    layoutStyles: template.layoutStyles || preset.layoutStyles || {},
    openingStyle: preset.openingStyle || template.openingStyle || 'khmer-royal',
    frontColor: template.primaryColor || preset.frontColor || template.frontColor || '',
    bottomColor: template.secondaryColor || preset.bottomColor || '',
    backgroundColor: template.backgroundColor || preset.backgroundColor || template.bgColor || '',
    ...Object.fromEntries(LOOK_FIELDS.filter(field => restored && Object.hasOwn(restored, field)).map(field => [field, restored[field]])),
    studioTemplateLooks: looks,
    coverImage: decorative ? cover : uploaded || cover,
  };
  if (!uploaded) return next;
  if (['the-digital-yes-wedding', 'emerald-luxe', 'emerald-canva-luxe-wedding', 'bliss-editorial-wedding', 'withjoy-modern-portal'].includes(code)) next.couplePhoto ||= uploaded;
  if (['royal-garden-cinematic', 'khmer-floral-gold'].includes(code)) next.invitationImage ||= uploaded;
  if (code === 'khmer-floral-gold') next.backgroundImage ||= uploaded;
  if (code.includes('celestial')) next.coverBackgroundImage ||= uploaded;
  return next;
}
import { creativeComponents, isMatchaPresentation } from "../../templates/creative/creativeDocument";
import { isOlivePresentation } from "../../templates/creative/olive/oliveRoyaleModel";
