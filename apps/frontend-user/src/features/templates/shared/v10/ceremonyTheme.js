export const CEREMONY_THEMES = {
  'floral-gold': ['#fff9e9', '#3b2b19', '#795018', '#e3c99b', '50% 50% 0 0', '/templates/khmer-floral-gold/effects/realistic/blossom-branch.webp'],
  'royal-garden': ['#162c25', '#fbf3df', '#f0c981', '#476552', '12px', '/creative-assets/garden-sprig.webp'],
  celestial: ['#1a1832', '#fcf1de', '#eabf87', '#655373', '42% 42% 0 0', ''],
  botanical: ['#ecf0e0', '#283522', '#4a5e36', '#b5c1a2', '120px 120px 8px 8px', '/creative-assets/garden-sprig.webp'],
  matcha: ['#465331', '#faf2dc', '#f1d58d', '#d5b57993', '8px', '/templates/angkor-matcha-silk/cinematic-flourish.webp'],
  palace: ['#fbe9e8', '#4d2434', '#873d52', '#d1a0a8', '160px 160px 18px 18px', '/creative-assets/pink-palace-rose-swag.webp'],
  silk: ['#f5e3d7', '#411d2a', '#87354c', '#bd8f89', '4px', ''],
  'digital-yes': ['#2e111a', '#fff2e5', '#f9c58b', '#79514a', '28px 6px', ''],
  emerald: ['#112d24', '#f6ead4', '#eac887', '#527662', '5px', '/creative-assets/garden-sprig.webp'],
  withjoy: ['#f9eef2', '#442232', '#8a4261', '#d0aaba', '24px', ''],
  bliss: ['#f6f1e7', '#2e2925', '#6e4a45', '#c8b4aa', '0px', ''],
  'canva-khmer': ['#f6ecd0', '#3e2b1b', '#79501a', '#b49b64', '30px 30px 3px 3px', ''],
  default: ['#faf2e5', '#38281e', '#735124', '#ceb68d', '8px', ''],
};

const TEMPLATE_THEMES = {
  'khmer-floral-gold': 'floral-gold',
  'royal-garden-cinematic': 'royal-garden',
  'khmer-celestial': 'celestial',
  'silk-heritage': 'silk',
  'the-digital-yes-wedding': 'digital-yes',
  'emerald-canva-luxe-wedding': 'emerald',
  'withjoy-modern-portal': 'withjoy',
  'bliss-editorial-wedding': 'bliss',
  'khmer-golden-canva-inspired-wedding': 'canva-khmer',
  'royal-botanical-heritage': 'botanical',
  'pink-palace-editorial': 'palace',
  'creative-pink-palace-editorial': 'palace',
  'creative-botanical-heritage': 'botanical',
  'angkor-matcha-silk': 'matcha',
};

export function ceremonyVariant(code) {
  return TEMPLATE_THEMES[String(code || '').trim().toLowerCase()] || 'default';
}

export function ceremonyTheme(variant) {
  const [paper, ink, accent, line, frame, ornament] = CEREMONY_THEMES[variant] || CEREMONY_THEMES.default;
  return {
    '--ceremony-paper': paper, '--ceremony-ink': ink, '--ceremony-accent': accent,
    '--ceremony-line': line, '--ceremony-frame': frame,
    '--ceremony-ornament': ornament ? `url("${ornament}")` : 'none',
  };
}
