const COVER_SELECTORS = [
  '[data-preview-section="cover"]',
  '[data-section-key="cover"]',
  '.pe-cover',
  '.ck-cover',
  '.sh-cover',
  '.kfg-opening',
  '.ee-cover',
  '.gr-gate',
  '.lv-cover',
];

const OPENING_SELECTORS = [
  '[data-preview-section="opening"]',
  '[data-section-key="opening"]',
  '.tx-opening-gate',
  '.kfg-opening',
  '.sh-cover',
  '.gr-gate',
  ...COVER_SELECTORS,
];

const DEFAULT_META = {
  previewSection: 'hero',
  requiresOpenGate: true,
  preferClosedGate: false,
  royalScene: 'information',
  selectors: ['[data-preview-section="hero"]', '[data-tx-section="hero"]', '.kc-hero', '.sh-hero', 'main', 'section'],
};

export const PREVIEW_SECTION_MAP = {
  cover: {
    previewSection: 'cover',
    requiresOpenGate: false,
    preferClosedGate: true,
    royalScene: 'entrance',
    selectors: COVER_SELECTORS,
  },
  palaceNames: {
    previewSection: 'cover',
    requiresOpenGate: false,
    preferClosedGate: true,
    royalScene: 'entrance',
    selectors: ['[data-section-key="couple"]', ...COVER_SELECTORS],
  },
  cinematicIntro: {
    previewSection: 'opening',
    requiresOpenGate: false,
    preferClosedGate: true,
    royalScene: 'entrance',
    selectors: OPENING_SELECTORS,
  },
  preWeddingVideo: {
    previewSection: 'opening',
    requiresOpenGate: false,
    preferClosedGate: true,
    royalScene: 'video',
    selectors: ['[data-preview-section="preWeddingVideo"]', '.rg-video-scene', ...OPENING_SELECTORS],
  },
  music: {
    previewSection: 'hero',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['.tx-music-btn', '.ck-music-btn', '.kfg-music', '[data-tx-section="hero"]', 'main'],
  },
  eventInfo: {
    previewSection: 'hero',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-preview-section="hero"]', '[data-tx-section="hero"]', '.kc-hero', '.sh-hero', '.ee-cover-copy', '#lv-hero', 'h1'],
  },
  languageMode: {
    previewSection: 'hero',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-tx-section="hero"]', '.kc-hero', 'h1'],
  },
  family: {
    previewSection: 'family',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="family"]',
      '[data-tx-section="couple"]',
      '[data-section-key="family"]',
      '[data-kc-section="family"]',
      '.kc-family',
      '.kfg-family',
      '#sh-formal',
      '.ck-couple',
    ],
  },
  couplePhoto: {
    previewSection: 'couplePhoto',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="couplePhoto"]',
      '[data-section-key="couplePhoto"]',
      '.kfg-couplePhoto',
      '.sh-hero-photo',
      '[data-tx-section="couple"]',
    ],
  },
  invitation: {
    previewSection: 'invitation',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="invitation"]',
      '[data-tx-section="message"]',
      '[data-section-key="invitation"]',
      '.kc-invitation',
      '.kfg-invitation',
      '.ck-details',
    ],
  },
  appearance: {
    previewSection: 'hero',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-tx-section="hero"]', '.kc-hero', 'main'],
  },
  invitationStyles: {
    previewSection: 'schedule',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-tx-section="schedule"]', '[data-section-key="schedule"]', '.kp-program'],
  },
  schedule: {
    previewSection: 'schedule',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="schedule"]',
      '[data-tx-section="schedule"]',
      '[data-section-key="schedule"]',
      '[data-ck-section="program"]',
      '#ck-program',
      '#sh-program',
      '#editorial-program',
      '#lv-schedule',
      '.kc-schedule',
      '.kfg-schedule',
      '.kp-program',
    ],
  },
  countdown: {
    previewSection: 'countdown',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="countdown"]',
      '[data-tx-section="countdown"]',
      '[data-section-key="countdown"]',
      '#lv-calendar',
      '.kc-countdown',
      '.kfg-countdown',
      '.kp-save-date',
    ],
  },
  venue: {
    previewSection: 'venue',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="venue"]',
      '[data-tx-section="venue"]',
      '[data-tx-section="map"]',
      '[data-section-key="map"]',
      '[data-section-key="venue"]',
      '#ee-venue',
      '#sh-venue',
      '.kc-venue',
      '.kfg-map',
      '.gr-location',
    ],
  },
  gallery: {
    previewSection: 'gallery',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="gallery"]',
      '[data-tx-section="gallery"]',
      '[data-section-key="gallery"]',
      '#lv-gallery',
      '.kc-gallery',
      '.kfg-gallery',
      '.sh-gallery',
    ],
  },
  story: {
    previewSection: 'story',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="story"]',
      '[data-tx-section="story"]',
      '[data-section-key="story"]',
      '.kc-story',
      '.sh-story',
    ],
  },
  dressCode: {
    previewSection: 'dressCode',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="dressCode"]',
      '[data-tx-section="dressCode"]',
      '[data-tx-section="dress"]',
      '[data-section-key="dressCode"]',
      '#editorial-dress',
      '.kc-dress',
      '.sh-dress',
    ],
  },
  party: {
    previewSection: 'party',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-preview-section="party"]', '[data-tx-section="party"]', '[data-section-key="party"]', '.kc-party'],
  },
  faq: {
    previewSection: 'faq',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: ['[data-preview-section="faq"]', '[data-tx-section="faq"]', '[data-section-key="faq"]', '#editorial-faq', '.kc-faq'],
  },
  khqr: {
    previewSection: 'gift',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="gift"]',
      '[data-tx-section="gift"]',
      '[data-section-key="gift"]',
      '#lv-gift',
      '.kc-gift',
      '.sh-gift',
      '.gr-gift',
    ],
  },
  menu: {
    previewSection: 'menu',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="menu"]',
      '[data-tx-section="menu"]',
      '[data-section-key="menu"]',
      '#menu',
      '.kp-menu-section',
    ],
  },
  closing: {
    previewSection: 'closing',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="closing"]',
      '[data-tx-section="closing"]',
      '[data-section-key="closing"]',
      '.kc-closing',
      '.kfg-closing',
      '.ck-footer',
      '.gr-closing',
      'footer',
    ],
  },
  ticketsQr: {
    previewSection: 'rsvp',
    requiresOpenGate: true,
    preferClosedGate: false,
    royalScene: 'information',
    selectors: [
      '[data-preview-section="rsvp"]',
      '[data-tx-section="rsvp"]',
      '[data-section-key="rsvp"]',
      '#ee-rsvp',
      '#sh-rsvp',
      '#rsvp',
      '.kc-rsvp',
      '.kfg-rsvp',
      '.ck-rsvp',
      '.gr-rsvp',
    ],
  },
};

export function getPreviewFollowMeta(sectionKey) {
  if (!sectionKey) return DEFAULT_META;
  return PREVIEW_SECTION_MAP[sectionKey] || {
    ...DEFAULT_META,
    previewSection: sectionKey,
    selectors: [
      `[data-preview-section="${sectionKey}"]`,
      `[data-tx-section="${sectionKey}"]`,
      `[data-section-key="${sectionKey}"]`,
      ...DEFAULT_META.selectors,
    ],
  };
}

export function findPreviewTargetElement(doc, sectionKey, itemId, blockId) {
  if (!doc || typeof doc.querySelector !== 'function') return null;

  if (itemId && /^[A-Za-z0-9_-]{1,80}$/.test(String(itemId))) {
    const itemEl = doc.querySelector(
      `[data-program-item-id="${itemId}"], [data-menu-item-id="${itemId}"], [data-item-id="${itemId}"]`
    );
    if (itemEl) return itemEl;
  }

  if (blockId && /^[A-Za-z0-9_-]{1,80}$/.test(String(blockId))) {
    const blockEl = doc.querySelector(`[data-block-id="${blockId}"], #design-${blockId}`);
    if (blockEl) return blockEl;
  }

  const meta = getPreviewFollowMeta(sectionKey);
  for (const selector of meta.selectors) {
    try {
      const candidate = doc.querySelector(selector);
      if (candidate) return candidate;
    } catch {
      // Ignore malformed selectors if any custom key passed
    }
  }
  return null;
}

export function focusPreviewElement(target, reducedMotion = false) {
  if (!target || typeof target.scrollIntoView !== 'function') return;
  try {
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    });
  } catch {
    target.scrollIntoView();
  }

  if (typeof document !== 'undefined') {
    document.querySelectorAll('.studio-highlight-pulse').forEach((node) => {
      node.classList.remove('studio-highlight-pulse');
    });
  }
  target.classList?.add('studio-highlight-pulse');
  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      target.classList?.remove('studio-highlight-pulse');
    }, 2200);
  }
}
