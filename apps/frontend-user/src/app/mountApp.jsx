import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { preloadDirectEntry } from './routes/lazyRoutePages.js';

preloadDirectEntry(location.pathname);

// Start the already-selected editor's static dependency graph while the router
// verifies the session and workspace. Module loading does not request a draft.
if (/^\/app\/events\/\d+\/invitation\/?$/i.test(location.pathname)) {
  void import('../features/invitations/InvitationEditFeature.jsx').catch(() => {});
}

if (location.pathname === '/templates/royal-garden-cinematic') {
  void import('../features/templates/layouts/RoyalGardenCinematic/RoyalGardenCinematicLayout.jsx').catch(() => {});
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
