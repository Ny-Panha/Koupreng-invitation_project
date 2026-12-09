import { expect, it } from 'vitest';
import { fieldStep, validateWizardStep } from './wizardSteps';

it('validates only the current information or schedule fields for every event type', () => {
  for (const type of ['WEDDING','ENGAGEMENT','BIRTHDAY','ANNIVERSARY','CORPORATE','OTHER']) {
    const info = validateWizardStep({}, type, 2);
    expect(info).toHaveProperty('title');
    expect(info).not.toHaveProperty('eventDate');
    expect(info).not.toHaveProperty('venueName');
    if (type === 'BIRTHDAY' || type === 'CORPORATE' || type === 'OTHER') {
      expect(info).not.toHaveProperty('groomName');
      expect(info).not.toHaveProperty('brideName');
      expect(info).not.toHaveProperty('partnerName');
    }
    expect(validateWizardStep({}, type, 3)).toHaveProperty('eventDate');
    expect(validateWizardStep({}, type, 3)).not.toHaveProperty('title');
  }
  expect(fieldStep('googleMapUrl')).toBe(3);
});
