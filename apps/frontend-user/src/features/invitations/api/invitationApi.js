import { api } from "@/shared/api/httpClient";
import { toQuery, unwrap } from "@/shared/api/helpers";
import { getDraft, saveDraft, deleteDraft } from "@/shared/storage/weddingStorage";

function publicParams(params) {
  if (typeof params === "string") {
    return { token: params };
  }
  return params || {};
}

function isLocalDraftId(id) {
  return typeof id === "string" && (id.startsWith("wed-") || !/^\d+$/.test(id));
}

export const invitationService = {
  listMine: (status, signal) =>
    api.get(`/v1/invitations/my${toQuery({ status })}`, signal ? { signal } : undefined).then(unwrap),
  access: (id, options) => api.get(`/v1/invitations/${id}/access`, options).then(unwrap),
  templateAccess: (id, templateId) => api.get(`/v1/invitations/${encodeURIComponent(id)}/templates/${encodeURIComponent(templateId)}/access`).then(unwrap),
  linkTeam: (id, organizationId, expectedUpdatedAt) => api.patch(`/v1/invitations/${id}/team`, { organizationId, expectedUpdatedAt }).then(unwrap),
  createDraft: (templateId = null) => api.post("/v1/invitations", {
    title: "សិរីមង្គលអាពាហ៍ពិពាហ៍ថ្មី",
    eventType: "WEDDING",
    templateId: Number(templateId) || null,
    visibility: "PRIVATE",
  }).then(unwrap),
  get: (id, options) => {
    if (isLocalDraftId(id)) {
      const draft = getDraft(id);
      if (draft) return Promise.resolve(draft);
    }
    return api.get(`/v1/invitations/${id}`, options).then(unwrap);
  },
  create: (data, options) => api.post("/v1/invitations", data, options).then(unwrap),
  update: (id, data, options) => {
    if (isLocalDraftId(id)) {
      return Promise.resolve(saveDraft({ ...data, id }));
    }
    return api.put(`/v1/invitations/${id}`, data, options).then(unwrap);
  },
  remove: (id) => {
    if (isLocalDraftId(id)) {
      deleteDraft(id);
      return Promise.resolve(true);
    }
    return api.delete(`/v1/invitations/${id}`).then(unwrap);
  },
  saveDraft: (id) => {
    if (isLocalDraftId(id)) return Promise.resolve(getDraft(id));
    return api.patch(`/v1/invitations/${id}/draft`).then(unwrap);
  },
  publish: (id, options) => {
    if (isLocalDraftId(id)) return Promise.resolve(getDraft(id));
    return api.patch(`/v1/invitations/${id}/publish`, undefined, options).then(unwrap);
  },
  unpublish: (id) => {
    if (isLocalDraftId(id)) return Promise.resolve(getDraft(id));
    return api.patch(`/v1/invitations/${id}/unpublish`).then(unwrap);
  },
  updateVisibility: (id, visibility) => {
    if (isLocalDraftId(id)) {
      const existing = getDraft(id);
      if (!existing) return Promise.resolve(null);
      const next = { ...existing, visibility };
      saveDraft(next);
      return Promise.resolve(next);
    }
    return api.patch(`/v1/invitations/${id}/visibility`, { visibility }).then(unwrap);
  },
  preview: (id) => {
    if (isLocalDraftId(id)) return Promise.resolve(getDraft(id));
    return api.get(`/v1/invitations/${id}/preview`).then(unwrap);
  },
  publicBySlug: (slug, params) =>
    api
      .get(`/v1/public/invitations/${encodeURIComponent(slug)}${toQuery(publicParams(params))}`, { skipAuth: true, suppressAuthRedirect: true })
      .then(unwrap),
  publicGuestView: (slug, params) =>
    api
      .get(`/v1/public/invitations/${encodeURIComponent(slug)}/guest-view${toQuery(publicParams(params))}`, { skipAuth: true, suppressAuthRedirect: true })
      .then(unwrap),
  verifyPublicAccess: (slug, data) =>
    api.post(`/v1/public/invitations/${encodeURIComponent(slug)}/access/verify`, data, { skipAuth: true, suppressAuthRedirect: true }).then(unwrap),
};

export default invitationService;
