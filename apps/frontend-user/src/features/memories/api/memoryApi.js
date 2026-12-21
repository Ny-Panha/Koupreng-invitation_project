import { api } from '@/shared/api/httpClient';
import { toQuery, unwrap } from '@/shared/api/helpers';

export const memoryApi = {
  listOwner: (invitationId, params = { page: 0, size: 24 }) =>
    api.get(`/v1/invitations/${invitationId}/memories${toQuery(params)}`).then(unwrap),

  uploadOwner: (invitationId, formData, onUploadProgress) =>
    api.post(`/v1/invitations/${invitationId}/memories`, formData, { onUploadProgress }).then(unwrap),

  updateMetadata: (invitationId, memoryId, payload) =>
    api.patch(`/v1/invitations/${invitationId}/memories/${memoryId}`, payload),

  listInvitation: (slug, access, page = 0) =>
    api.get(`/v1/public/invitations/${encodeURIComponent(slug)}/memories${toQuery({ ...access, page })}`,
      { skipAuth: true, suppressAuthRedirect: true }).then(unwrap),

  invitationContentUrl: (slug, memoryId, access) =>
    `/api/v1/public/invitations/${encodeURIComponent(slug)}/memories/${encodeURIComponent(memoryId)}/content${toQuery(access)}`,

  moderate: (invitationId, memoryId, status) =>
    api
      .patch(`/v1/invitations/${invitationId}/memories/${memoryId}/moderate`, { status })
      .then(unwrap),

  remove: (invitationId, memoryId) =>
    api.delete(`/v1/invitations/${invitationId}/memories/${memoryId}`).then(unwrap),

  fetchOwnerImageBlob: (invitationId, memoryId, signal) =>
    api
      .get(`/v1/invitations/${invitationId}/memories/${memoryId}/content`, {
        responseType: 'blob',
        signal,
      })
      .then((res) => res?.data ?? res),

  listPhotographerPasses: (invitationId) =>
    api.get(`/v1/invitations/${invitationId}/memories/photographer-passes`).then(unwrap),

  createPhotographerPass: (invitationId, label) =>
    api
      .post(`/v1/invitations/${invitationId}/memories/photographer-passes`, { label })
      .then(unwrap),

  revokePhotographerPass: (invitationId, passId) =>
    api
      .delete(`/v1/invitations/${invitationId}/memories/photographer-passes/${passId}`)
      .then(unwrap),

  listPublic: (slug, welcomeToken, page = 0, size = 24) =>
    api
      .get(
        `/v1/public/welcome/${encodeURIComponent(slug)}/memories${toQuery({
          w: welcomeToken,
          page,
          size,
        })}`,
        { skipAuth: true, suppressAuthRedirect: true }
      )
      .then(unwrap),

  publicContentUrl: (slug, memoryId, welcomeToken) =>
    `/api/v1/public/welcome/${encodeURIComponent(slug)}/memories/${memoryId}/content${toQuery({
      w: welcomeToken,
    })}`,

  uploadPublicGuest: (slug, welcomeToken, formData) =>
    api
      .post(
        `/v1/public/welcome/${encodeURIComponent(slug)}/memories${toQuery({ w: welcomeToken })}`,
        formData,
        { skipAuth: true, suppressAuthRedirect: true }
      )
      .then(unwrap),

  getPhotographerPortal: (slug, accessToken) =>
    api
      .get(
        `/v1/public/photographer/${encodeURIComponent(slug)}/memories${toQuery({
          access: accessToken,
        })}`,
        { skipAuth: true, suppressAuthRedirect: true }
      )
      .then(unwrap),

  uploadPhotographer: (slug, accessToken, formData) =>
    api
      .post(
        `/v1/public/photographer/${encodeURIComponent(slug)}/memories${toQuery({
          access: accessToken,
        })}`,
        formData,
        { skipAuth: true, suppressAuthRedirect: true }
      )
      .then(unwrap),
};
