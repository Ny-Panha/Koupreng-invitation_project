import { createPwaController } from './pwaRuntime';

export const adminPwaController = createPwaController({
  appId: 'admin',
  swUrl: '/admin-sw.js',
  scope: '/',
});
