import { describe, expect, it } from 'vitest';
import { templateRegistry } from '../../templates/registry/templateRegistry';
import { getStudioTemplateProfile, studioEnabledSections, switchStudioTemplate } from './studioTemplateProfile';
import { resolveStudioSection } from './studioNavigation';

const layouts = [
  ['khmer-floral-gold', ['couplePhoto', 'gallery', 'khqr', 'closing', 'invitationStyles'], ['story', 'dressCode']],
  ['royal-garden-cinematic', ['cinematicIntro', 'dressCode', 'closing'], ['party', 'faq', 'story']],
  ['angkor-sunrise-3d', ['cover', 'family', 'appearance', 'schedule', 'story', 'gallery', 'khqr'], ['dressCode', 'party', 'faq', 'couplePhoto']],
  ['khmer-grand-hall-3d', ['cover', 'family', 'appearance', 'schedule', 'story', 'gallery', 'khqr'], ['dressCode', 'party', 'faq', 'couplePhoto']],
  ['housewarming-golden-residence', ['cover', 'family', 'appearance', 'schedule', 'khqr'], ['dressCode', 'story', 'preWeddingVideo']],
  ['khmer-celestial', ['appearance', 'gallery', 'party', 'faq'], ['couplePhoto', 'cinematicIntro']],
  ['silk-heritage', ['appearance', 'story', 'family'], ['party', 'cinematicIntro']],
  ['the-digital-yes-wedding', ['gallery', 'dressCode', 'faq'], ['story', 'party']],
  ['emerald-canva-luxe-wedding', ['schedule', 'gallery', 'khqr'], ['story', 'party']],
  ['withjoy-modern-portal', ['story', 'gallery', 'closing'], ['party', 'cinematicIntro']],
  ['bliss-editorial-wedding', ['gallery', 'faq', 'closing'], ['story', 'party', 'family']],
  ['khmer-golden-canva-inspired-wedding', ['story', 'gallery', 'khqr', 'closing'], ['party']],
  ['engagement-elegance', ['couplePhoto', 'gallery', 'schedule', 'countdown'], ['party', 'faq', 'dressCode', 'story', 'khqr', 'preWeddingVideo']],
  ['template-boilerplate', ['story', 'schedule', 'countdown'], ['dressCode', 'faq', 'closing']],
  ['event-essential', ['cover', 'invitation', 'venue', 'countdown', 'schedule'], ['gallery', 'music', 'party', 'family', 'khqr']],
  ['koupreng-demo-wedding', ['cover', 'story', 'gallery', 'schedule'], ['cinematicIntro']],
];

describe('Studio template profiles', () => {
  it.each(layouts)('uses the renderer-supported sections for %s', (code, visible, hidden) => {
    const { sectionOrder } = getStudioTemplateProfile({ code });
    const shared = hidden.includes('preWeddingVideo') ? ['eventInfo'] : ['eventInfo', 'preWeddingVideo'];
    expect(sectionOrder).toEqual(expect.arrayContaining([...shared, ...visible]));
    expect(hidden.filter(section => sectionOrder.includes(section))).toEqual([]);
    expect(new Set(sectionOrder).size).toBe(sectionOrder.length);
  });

  it.each(Object.keys(templateRegistry))('keeps renderer aliases consistent (%s)', code => {
    const [canonical] = layouts.find(([name]) => templateRegistry[name] === templateRegistry[code]);
    expect(getStudioTemplateProfile({ code }).sectionOrder).toEqual(getStudioTemplateProfile({ code: canonical }).sectionOrder);
  });

  it('keeps fallback templates editable without exposing unverified controls', () => {
    const { sectionOrder } = getStudioTemplateProfile({ code: 'unregistered-template' });
    expect(sectionOrder).toEqual(['eventInfo', 'languageMode']);
    expect(resolveStudioSection('guestExperience', sectionOrder)).toBe('eventInfo');
  });

  it('includes the Botanical soundtrack by default and respects a host choice of silence', () => {
    const profile = getStudioTemplateProfile({ code: 'creative-botanical-heritage', creativeVersionId: 1,
      creativeDocument: { schemaVersion: 1, rendererMode: 'creative', theme: {},
        opening: { enabled: true, style: 'botanical-cinematic', duration: 27000 },
        components: [{ id: 'garden-cover', type: 'ORNATE_COVER', props: { scalloped: true } }],
      },
    });
    expect(profile.sectionOrder).toContain('music');
    expect(studioEnabledSections({}, profile).music).toBe(true);
    expect(studioEnabledSections({ musicTrackId: 'none' }, profile).music).toBe(false);
  });

  it('leaves authored data available when capability flags change and after a save roundtrip', () => {
    const draft = {
      templateId: 'khmer-celestial', hostName: 'Authored host', groomName: 'Different groom',
      photos: [{ url: '/photo.jpg' }], musicUrl: '/song.mp3', schedule: [{ title: 'Dinner' }],
      showSchedule: false, showParty: true, storyChapters: [{ title: 'Our story' }],
      frontColor: '#123456', openingStyle: 'custom-envelope',
      studioSectionVisibility: { gallery: true, rsvp: false, newerSection: { visibility: 'private' } },
    };
    const essentialTemplate = { code: 'event-essential', primaryColor: '#987654' };
    const essential = switchStudioTemplate(draft, essentialTemplate, {});
    const essentialVisibility = studioEnabledSections(essential, getStudioTemplateProfile(essentialTemplate));
    expect(essentialVisibility).toMatchObject({ gallery: false, music: false, story: false, party: false, schedule: false, rsvp: false });
    expect(essential).toMatchObject({ hostName: 'Authored host', frontColor: '#987654', photos: draft.photos, storyChapters: draft.storyChapters });

    const celestialTemplate = { code: 'khmer-celestial', primaryColor: '#ffffff' };
    const restored = switchStudioTemplate(JSON.parse(JSON.stringify(essential)), celestialTemplate, {});
    expect(restored).toMatchObject(draft);
    expect(studioEnabledSections(restored, getStudioTemplateProfile(celestialTemplate))).toMatchObject({
      gallery: true, music: true, story: true, party: true, schedule: false, rsvp: false,
      newerSection: { visibility: 'private' },
    });
  });
});
