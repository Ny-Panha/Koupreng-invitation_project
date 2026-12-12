import { createPwaController } from './pwaRuntime';

export const userPwaController = createPwaController({
  appId: 'user',
  swUrl: '/sw.js',
  scope: '/',
});
