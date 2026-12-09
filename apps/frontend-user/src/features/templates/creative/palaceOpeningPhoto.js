import { safeIntroMedia } from '../shared/cinematicIntro';

export const PALACE_OPENING_PHOTO = '/creative-assets/pink-palace-opening-photo.webp';

export function palaceOpeningPhoto(value, thumbnail) {
  const src = safeIntroMedia(value);
  if (!src || src === thumbnail || src === '/creative-assets/pink-palace-poster.webp' ||
    src === '/facebook/all/03-card/cover-card.jpg') return PALACE_OPENING_PHOTO;
  return src;
}
