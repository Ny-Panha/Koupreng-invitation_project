import { api } from "../../../shared/api/adminHttpClient";

const path = "/v1/admin/templates/creative";
const unwrap = response => response.data?.data ?? response.data;

export const studioApi = {
  contract: () => api.get(`${path}/contract`).then(unwrap),
  create: input => api.post(path, input).then(unwrap),
  draft: id => api.get(`${path}/${id}`).then(unwrap),
  save: (id, input) => api.put(`${path}/${id}`, input).then(unwrap),
  duplicate: (id, input) => api.post(`${path}/${id}/duplicate`, input || {}).then(unwrap),
  updateMetadata: (id, input) => api.patch(`${path}/${id}/metadata`, input).then(unwrap),
  migrateLegacyAll: () => api.post(`${path}/migrate-legacy`, {}).then(unwrap),
  validate: (id, input) => api.post(`${path}/${id}/validate`, input).then(unwrap),
  publish: (id, revision) => api.post(`${path}/${id}/publish`, { revision }).then(unwrap),
  versions: id => api.get(`${path}/${id}/versions`).then(unwrap),
  restore: (id, versionId, revision, activate) =>
    api.post(`${path}/${id}/versions/${versionId}/restore`, { revision }, { params: { activate } }).then(unwrap),
  assets: () => api.get(`${path}/assets`).then(unwrap),
  upload: (file, metadata, onUploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    for (const [key, value] of Object.entries(metadata)) form.append(key, String(value));
    return api.post(`${path}/assets`, form, { onUploadProgress, timeout: 120000 }).then(unwrap);
  },
  updateAsset: (id, { favorite = false, archived = false, ...metadata }) =>
    api.patch(`${path}/assets/${id}`, { ...metadata, favorite, archived }).then(unwrap),
  presets: () => api.get(`${path}/presets`).then(unwrap),
  savePreset: input => api.post(`${path}/presets`, input).then(unwrap),
  updatePreset: (id, { favorite = false, archived = false }) =>
    api.patch(`${path}/presets/${id}`, { favorite, archived }).then(unwrap),
};
