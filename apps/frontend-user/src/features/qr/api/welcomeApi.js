import { api } from '@/shared/api/httpClient';
import { toQuery, unwrap } from '@/shared/api/helpers';

export const welcomeApi = {
  getWelcomeQr: (invitationId) =>
    api.get(`/v1/invitations/${invitationId}/welcome-qr`).then(unwrap),

  regenerateWelcomeQr: (invitationId) =>
    api.post(`/v1/invitations/${invitationId}/welcome-qr/regenerate`, {}).then(unwrap),

  updateWelcomeSettings: (invitationId, settings) =>
    api.patch(`/v1/invitations/${invitationId}/welcome-qr/settings`, settings).then(unwrap),

  getPublicWelcomeHub: (slug, welcomeToken) =>
    api
      .get(`/v1/public/welcome/${encodeURIComponent(slug)}${toQuery({ w: welcomeToken })}`, {
        skipAuth: true,
        suppressAuthRedirect: true,
      })
      .then(unwrap),

  lookupPublicSeat: (slug, payload, options = {}) =>
    api
      .post(`/v1/public/welcome/${encodeURIComponent(slug)}/seat-lookup`, payload, {
        skipAuth: true,
        suppressAuthRedirect: true,
        ...(options?.signal ? { signal: options.signal } : {}),
      })
      .then(unwrap),

  getPublicGuestPortal: (slug, guestToken, welcomeToken) =>
    api
      .get(
        `/v1/public/welcome/${encodeURIComponent(slug)}/guest/${encodeURIComponent(guestToken)}${toQuery({ w: welcomeToken })}`,
        {
          skipAuth: true,
          suppressAuthRedirect: true,
        }
      )
      .then(unwrap),

  listPublicWishes: (slug, welcomeToken) =>
    api
      .get(`/v1/public/welcome/${encodeURIComponent(slug)}/wishes${toQuery({ w: welcomeToken })}`, {
        skipAuth: true,
        suppressAuthRedirect: true,
      })
      .then(unwrap),

  submitPublicWish: (slug, payload) =>
    api
      .post(`/v1/public/welcome/${encodeURIComponent(slug)}/wishes`, payload, {
        skipAuth: true,
        suppressAuthRedirect: true,
      })
      .then(unwrap),
};
