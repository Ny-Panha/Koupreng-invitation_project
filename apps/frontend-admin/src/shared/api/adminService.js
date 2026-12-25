import { api } from "./adminHttpClient";

function unwrap(response) {
  return response?.data ?? response;
}

function unwrapApiData(response) {
  const body = unwrap(response);
  return body?.data ?? body;
}

function broadcastCatalogChange() {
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

function broadcastMusicChange() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("koupreng.musicCatalog.version", String(Date.now()));
  } catch {
    // Ignore storage quota restrictions.
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel("koupreng-music-catalog");
      channel.postMessage({ type: "MUSIC_CATALOG_INVALIDATED", at: Date.now() });
      channel.close();
    } catch {
      // Ignore restricted contexts.
    }
  }
}

export const adminService = {
  users: () => api.get("/v1/admin/users").then(unwrap),
  customerDirectory: (params) => api.get("/v1/admin/customers", { params }).then(unwrap),
  createUser: (payload) => api.post("/v1/admin/users", payload).then(unwrap),
  createCustomer: (payload) => api.post("/v1/admin/customers", payload).then(unwrap),
  resetCustomerActivation: (userId, payload) => api.post(`/v1/admin/customers/${userId}/activation-reset`, payload).then(unwrap),
  grantCatalog: () => api.get("/v1/admin/customers/grant-catalog").then(unwrap),
  customerSubscriptions: (userId) => api.get(`/v1/admin/customers/${userId}/subscriptions`).then(unwrap),
  changeSubscriptionGrant: (userId, payload) => api.post(`/v1/admin/customers/${userId}/subscription-grants`, payload).then(unwrap),
  user: (userId) => api.get(`/v1/admin/users/${userId}`).then(unwrap),
  userInvitations: (userId) => api.get(`/v1/admin/users/${userId}/invitations`).then(unwrap),
  activateUser: (userId) => api.patch(`/v1/admin/users/${userId}/activate`, {}).then(unwrap),
  deactivateUser: (userId) => api.patch(`/v1/admin/users/${userId}/deactivate`, {}).then(unwrap),
  updateUserRole: (userId, role) => api.patch(`/v1/admin/users/${userId}/role`, { role }).then(unwrap),

  templates: () => api.get("/v1/admin/templates").then(unwrap),
  template: (templateId) => api.get(`/v1/admin/templates/${templateId}`).then(unwrap),
  createTemplate: (payload) => api.post("/v1/admin/templates", payload).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  updateTemplate: (templateId, payload) => api.put(`/v1/admin/templates/${templateId}`, payload).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  activateTemplate: (templateId) => api.patch(`/v1/admin/templates/${templateId}/activate`, {}).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  deactivateTemplate: (templateId) => api.patch(`/v1/admin/templates/${templateId}/deactivate`, {}).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  updateTemplatePremium: (templateId, premium) =>
    api.patch(`/v1/admin/templates/${templateId}/premium`, { premium }).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  updateTemplateFeatured: (templateId, featured) =>
    api.patch(`/v1/admin/templates/${templateId}/featured`, { featured }).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),
  deleteTemplate: (templateId) => api.delete(`/v1/admin/templates/${templateId}`).then(unwrap).then((res) => { broadcastCatalogChange(); return res; }),

  invitations: () => api.get("/v1/admin/invitations").then(unwrap),
  updateInvitationStatus: (invitationId, status) =>
    api.patch(`/v1/admin/invitations/${invitationId}/status`, { status }).then(unwrap),
  moderateInvitation: (invitationId, payload) =>
    api.patch(`/v1/admin/invitations/${invitationId}/moderate`, payload).then(unwrap),
  activateInvitation: (invitationId) => api.patch(`/v1/admin/invitations/${invitationId}/activate`, {}).then(unwrap),
  deactivateInvitation: (invitationId) => api.patch(`/v1/admin/invitations/${invitationId}/deactivate`, {}).then(unwrap),

  report: (name, params) => api.get(`/v1/admin/reports/${name}`, { params }).then(unwrap),
  invitationsReport: (params, signal) => api.get("/v1/admin/reports/invitations", { params, signal }).then(unwrapApiData),
  paymentsReport: (params) => api.get("/v1/admin/reports/payments", { params }).then(unwrapApiData),
  platformReport: (params) => api.get("/v1/admin/reports/platform", { params }).then(unwrapApiData),
  exportInvitationsCsv: (params) => api.get("/v1/admin/reports/invitations/export", { params, responseType: "blob" }),
  exportPaymentsCsv: (params) => api.get("/v1/admin/reports/payments/export", { params, responseType: "blob" }),
  reportDefinitions: () => api.get("/v1/admin/reports/management/definitions").then(unwrapApiData),
  managementReport: (name, params, signal) => api.get(`/v1/admin/reports/management/${encodeURIComponent(name)}`, { params, signal }).then(unwrapApiData),
  exportManagementReport: (name, format, params) => api.get(`/v1/admin/reports/management/${encodeURIComponent(name)}/export/${encodeURIComponent(format)}`, { params, responseType: "blob", timeout: 180000 }),
  systemLogs: () => api.get("/v1/admin/system-logs").then(unwrap),

  payments: () => api.get("/v1/admin/payments").then(unwrap),
  paymentProviderHealth: () => api.get("/v1/admin/payments/providers/health").then(unwrapApiData),
  paymentWebhookDeliveries: () => api.get("/v1/admin/payments/webhooks/deliveries").then(unwrapApiData),
  paymentReconciliationQueue: () => api.get("/v1/admin/payments/reconciliation", { params: { page: 0, size: 20 } }).then(unwrapApiData),
  payment: (orderCode) => api.get(`/v1/admin/payments/${encodeURIComponent(orderCode)}`).then(unwrap),
  paymentEvidence: (orderCode) =>
    api.get(`/v1/admin/payments/${encodeURIComponent(orderCode)}/evidence`).then(unwrap),
  confirmPayment: (payload) => api.post("/v1/admin/payments/confirm", payload).then(unwrap),

  packages: () => api.get("/v1/admin/packages").then(unwrap),
  subscriptions: () => api.get("/v1/admin/subscriptions").then(unwrap),
  createPackage: (payload) => api.post("/v1/admin/packages", payload).then(unwrap),
  updatePackage: (packageId, payload) => api.put(`/v1/admin/packages/${packageId}`, payload).then(unwrap),
  activatePackage: (packageId) => api.patch(`/v1/admin/packages/${packageId}/activate`, {}).then(unwrap),
  deactivatePackage: (packageId) => api.patch(`/v1/admin/packages/${packageId}/deactivate`, {}).then(unwrap),
  togglePackageVisibility: (packageId) => api.patch(`/v1/admin/packages/${packageId}/toggle-visibility`, {}).then(unwrap),

  notifications: (params) => api.get("/v1/admin/notifications", { params }).then(unwrap),
  createNotification: (payload) => api.post("/v1/admin/notifications", payload).then(unwrap),
  updateNotificationStatus: (notificationId, payload) =>
    api.patch(`/v1/admin/notifications/${notificationId}/status`, payload).then(unwrap),

  apiMonitorEvents: (params) => api.get("/v1/admin/dev-monitor/events", { params }).then(unwrap),
  apiMonitorStats: () => api.get("/v1/admin/dev-monitor/stats").then(unwrap),
  clearApiMonitor: () => api.post("/v1/admin/dev-monitor/clear").then(unwrap),

  systemHealth: () => api.get("/v1/admin/system-health").then(unwrapApiData),
  alerts: () => api.get("/v1/admin/alerts").then(unwrapApiData),
  systemReport: () => api.get("/v1/admin/reports/system").then(unwrapApiData),
  analyticsDelivery: () => api.get("/v1/admin/analytics/delivery").then(unwrapApiData),
  telegramAdminConfig: () => api.get("/v1/telegram/experience/admin/config").then(unwrapApiData),
  appHealth: () => api.get("/health").then(unwrap),

  musicTracks: () => api.get("/v1/admin/music").then(unwrapApiData),
  importMusicByUrl: (payload) =>
    api.post("/v1/admin/music/import-url", payload, { timeout: 180000 }).then(unwrapApiData).then((res) => {
      broadcastMusicChange();
      return res;
    }),
  uploadMusicTrack: (file, metadata = {}, onUploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    if (metadata.title) form.append("title", metadata.title);
    if (metadata.artist) form.append("artist", metadata.artist);
    if (metadata.description) form.append("description", metadata.description);
    return api.post("/v1/admin/music/upload", form, { onUploadProgress, timeout: 120000 }).then(unwrapApiData).then((res) => {
      broadcastMusicChange();
      return res;
    });
  },
  deleteMusicTrack: (id) =>
    api.delete(`/v1/admin/music/${id}`).then(unwrapApiData).then((res) => {
      broadcastMusicChange();
      return res;
    }),
};

export const adminManagementService = adminService;
export default adminService;
