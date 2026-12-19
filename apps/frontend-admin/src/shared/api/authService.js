import { api } from "./adminHttpClient";

/**
 * Auth endpoints. The backend returns { accessToken, tokenType, expiresAt, user }.
 * Only users whose role is ADMIN are allowed to use this panel.
 */
export const authService = {
  login: (identifier, password) =>
    api.post("/auth/login", { identifier, password }, { skipAuth: true }),

  logout: (options) => api.post("/auth/logout", undefined, options),

  forgotPassword: (email) =>
    api.post("/auth/forgot-password", { email }, { skipAuth: true }),

  resetPassword: (token, newPassword) =>
    api.post("/auth/reset-password", { token, newPassword }, { skipAuth: true }),
};

export default authService;
