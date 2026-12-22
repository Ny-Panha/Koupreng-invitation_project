import { describe, it, expect } from 'vitest';
import { getEventExamples, getFieldHelpers, getEventFieldLabels, getFamilySectionConfig, EVENT_EXAMPLES, FAMILY_SECTION_CONFIG } from './eventPlaceholders';

describe('eventPlaceholders', () => {
  it('leaves removed example personal names blank while keeping venue prefixes', () => {
    const kmWedding = getEventExamples('WEDDING', 'km');
    expect(kmWedding.title).toBe('');
    expect(kmWedding.groomName).toBe('');
    expect(kmWedding.brideName).toBe('');
    expect(kmWedding.hostName).toBe('');
    expect(kmWedding.partnerName).toBe('');
    expect(kmWedding.parentGroomFather).toBe('');
    expect(kmWedding.parentGroomMother).toBe('');
    expect(kmWedding.parentBrideFather).toBe('');
    expect(kmWedding.parentBrideMother).toBe('');
    expect(kmWedding.venueName).toContain('ឧ. សណ្ឋាគារ');

    const enWedding = getEventExamples('WEDDING', 'en');
    expect(enWedding.title).toBe('');
    expect(enWedding.groomName).toBe('');
    expect(enWedding.brideName).toBe('');
    expect(enWedding.hostName).toBe('');
    expect(enWedding.partnerName).toBe('');
    expect(enWedding.parentGroomFather).toBe('');
    expect(enWedding.parentGroomMother).toBe('');
    expect(enWedding.parentBrideFather).toBe('');
    expect(enWedding.parentBrideMother).toBe('');
    expect(enWedding.venueName).toContain('e.g. Sokha Hotel');
  });

  it('supports all core event types without removed names or literal null strings', () => {
    const types = ['WEDDING', 'ENGAGEMENT', 'BIRTHDAY', 'HOUSEWARMING', 'ANNIVERSARY', 'CORPORATE', 'OTHER'];
    const clearedTitles = new Set(['WEDDING', 'ENGAGEMENT', 'ANNIVERSARY']);
    const removedPattern = /វីរៈ|សុម៉ាលី|virak|vireak|somaly|ឈឹម|គង់|ឡុង|ម៉ៅ|chhim|kong|long|mao|\bnull\b|\bundefined\b/i;

    for (const type of types) {
      const km = getEventExamples(type, 'km');
      const en = getEventExamples(type, 'en');
      expect(km.venueName).toBeTruthy();
      expect(en.venueName).toBeTruthy();
      if (clearedTitles.has(type)) {
        expect(km.title).toBe('');
        expect(en.title).toBe('');
      } else {
        expect(km.title).toBeTruthy();
        expect(en.title).toBeTruthy();
      }
      for (const value of [...Object.values(km), ...Object.values(en)]) {
        expect(value).not.toMatch(removedPattern);
      }
      const kmFamily = getFamilySectionConfig(type, 'km');
      const enFamily = getFamilySectionConfig(type, 'en');
      if (type !== 'HOUSEWARMING') {
        expect(kmFamily.hostNamePlaceholder).toBe('');
        expect(enFamily.hostNamePlaceholder).toBe('');
      }
    }

    expect(JSON.stringify({ EVENT_EXAMPLES, FAMILY_SECTION_CONFIG })).not.toMatch(removedPattern);
  });

  it('falls back safely for unknown event types', () => {
    const fallback = getEventExamples('UNKNOWN_EVENT_TYPE', 'km');
    expect(fallback.title).toBe(EVENT_EXAMPLES.WEDDING.km.title);
  });

  it('provides field helper descriptions in both languages', () => {
    const kmHelpers = getFieldHelpers('km');
    expect(kmHelpers.title).toContain('ក្របសំបុត្រអញ្ជើញ');
    expect(kmHelpers.venueAddress).toContain('អាសយដ្ឋាន');

    const enHelpers = getFieldHelpers('en');
    expect(enHelpers.title).toContain('invitation cover');
    expect(enHelpers.venueAddress).toContain('address');
  });

  it('provides event-specific field labels for wedding, birthday, corporate, and anniversary', () => {
    const kmWeddingLabels = getEventFieldLabels('WEDDING', 'km');
    expect(kmWeddingLabels.groom).toBe('ឈ្មោះកូនកំលោះ');
    expect(kmWeddingLabels.bride).toBe('ឈ្មោះកូនក្រមុំ');
    expect(kmWeddingLabels.hideBride).toBe(false);
    expect(kmWeddingLabels.brideRequired).toBe(true);

    const kmBirthdayLabels = getEventFieldLabels('BIRTHDAY', 'km');
    expect(kmBirthdayLabels.groom).toBe('ឈ្មោះម្ចាស់ខួបកំណើត');
    expect(kmBirthdayLabels.hideBride).toBe(true);

    const enCorporateLabels = getEventFieldLabels('CORPORATE', 'en');
    expect(enCorporateLabels.groom).toBe('Organization / Company name');
    expect(enCorporateLabels.brideRequired).toBe(false);

    const kmAnniversaryLabels = getEventFieldLabels('ANNIVERSARY', 'km');
    expect(kmAnniversaryLabels.groom).toBe('ឈ្មោះស្វាមី');
    expect(kmAnniversaryLabels.bride).toBe('ឈ្មោះភរិយា');
  });

  it('provides event-specific family section configurations and layout options', () => {
    const kmWeddingFamily = getFamilySectionConfig('WEDDING', 'km');
    expect(kmWeddingFamily.sideGroomLegend).toBe('ក្រុមគ្រួសារខាងកូនកំលោះ (ដៃគូទី១)');
    expect(kmWeddingFamily.sideBrideLegend).toBe('ក្រុមគ្រួសារខាងកូនក្រមុំ (ដៃគូទី២)');
    expect(kmWeddingFamily.layouts['groom-left']).toBe('កូនកំលោះខាងឆ្វេង / កូនក្រមុំខាងស្តាំ');

    const enCorporateFamily = getFamilySectionConfig('CORPORATE', 'en');
    expect(enCorporateFamily.sideGroomLegend).toBe('Host organization / Leadership');
    expect(enCorporateFamily.sideBrideLegend).toBe('Partners / Co-organizers');
    expect(enCorporateFamily.sideGroomLabelPlaceholder).toBe('e.g. Organizing committee');
    expect(enCorporateFamily.layouts['groom-left']).toBe('Host org left / co-hosts right');

    const kmBirthdayFamily = getFamilySectionConfig('BIRTHDAY', 'km');
    expect(kmBirthdayFamily.sideGroomLegend).toBe('ក្រុមគ្រួសារម្ចាស់ខួប / អ្នករៀបចំចម្បង');
    expect(kmBirthdayFamily.sideGroomLabelPlaceholder).toBe('ឧ. ក្រុមគ្រួសារម្ចាស់ខួប');

    const kmEngagementFamily = getFamilySectionConfig('ENGAGEMENT', 'km');
    expect(kmEngagementFamily.sideGroomLegend).toBe('ក្រុមគ្រួសារខាងកូនកំលោះ (គូដណ្តឹង)');
    expect(kmEngagementFamily.sideBrideLegend).toBe('ក្រុមគ្រួសារខាងកូនក្រមុំ (គូដណ្តឹង)');

    const enAnniversaryFamily = getFamilySectionConfig('ANNIVERSARY', 'en');
    expect(enAnniversaryFamily.sideGroomLegend).toBe("Husband's family (first partner)");
    expect(enAnniversaryFamily.sideBrideLegend).toBe("Wife's family (second partner)");

    const fallbackFamily = getFamilySectionConfig('NON_EXISTENT_TYPE', 'en');
    expect(fallbackFamily.sideGroomLegend).toBe('First partner / groom family');
  });
});
