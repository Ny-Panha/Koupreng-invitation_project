import { validateEventForm } from './eventCreation';

export const SCHEDULE_FIELDS = ['eventDate', 'eventTime', 'venueName', 'venueAddress', 'googleMapUrl'];
export const fieldStep = key => SCHEDULE_FIELDS.includes(key) ? 3 : 2;
export function validateWizardStep(form, type, step, en = true) {
  return Object.fromEntries(Object.entries(validateEventForm(form, type, { en })).filter(([key]) => fieldStep(key) === step));
}
