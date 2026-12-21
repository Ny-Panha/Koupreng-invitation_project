export function isAuthScreen(pathname) {
  return /^\/(?:login|register|forgot-password|reset-password)\/?$/i.test(pathname);
}
