import "./styles/index.css";
import { readEmbeddedPreviewChannel } from "./shared/preview/previewMessaging";

const params = new URLSearchParams(location.search);
const studioPreview = params.get('studio') === 'true' && params.get('embed') === 'true'
  && /^\/templates\/[^/]+\/preview\/?$/.test(location.pathname)
  && readEmbeddedPreviewChannel()?.origin === location.origin;

if (studioPreview) {
  void import('./features/wedding-site/mountStudioPreview.jsx').catch(() => import('./app/mountApp.jsx'));
} else {
  void import('./app/mountApp.jsx');
}
