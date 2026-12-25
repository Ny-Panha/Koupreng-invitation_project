import { api } from "../../../shared/api/adminHttpClient";

const path = "/v1/admin/templates/creative";
const unwrap = response => response.data?.data ?? response.data;

export function broadcastCatalogChange() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("koupreng.templateCatalog.version", String(Date.now()));
  } catch {
    // Ignore storage quota restrictions.
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel("koupreng-template-catalog");
      channel.postMessage({ type: "CATALOG_INVALIDATED", at: Date.now() });
      channel.close();
    } catch {
      // Ignore restricted contexts.
    }
  }
}

export const studioApi = {
  contract: () => api.get(`${path}/contract`).then(unwrap),
  create: input => api.post(path, input).then(unwrap),
  draft: id => api.get(`${path}/${id}`).then(unwrap),
  save: (id, input) => api.put(`${path}/${id}`, input).then(unwrap),
  duplicate: (id, input) => api.post(`${path}/${id}/duplicate`, input || {}).then(unwrap),
  updateMetadata: (id, input) => api.patch(`${path}/${id}/metadata`, input).then(unwrap).then(res => { broadcastCatalogChange(); return res; }),
  migrateLegacyAll: () => api.post(`${path}/migrate-legacy`, {}).then(unwrap),
  validate: (id, input) => api.post(`${path}/${id}/validate`, input).then(unwrap),
  publish: (id, revision) => api.post(`${path}/${id}/publish`, { revision }).then(unwrap).then(res => { broadcastCatalogChange(); return res; }),
  versions: id => api.get(`${path}/${id}/versions`).then(unwrap),
  restore: (id, versionId, revision, activate) =>
    api.post(`${path}/${id}/versions/${versionId}/restore`, { revision }, { params: { activate } }).then(unwrap)
      .then(res => { if (activate) broadcastCatalogChange(); return res; }),
  assets: () => api.get(`${path}/assets`).then(unwrap),
  music: () => api.get("/v1/admin/music").then(unwrap),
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
