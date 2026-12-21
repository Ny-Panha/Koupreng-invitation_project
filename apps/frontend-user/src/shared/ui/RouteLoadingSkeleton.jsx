import { matchPath, useLocation } from 'react-router-dom';
import { PageSkeleton, LoadingRegion } from './LoadingState';

const EVENT_LAYOUTS = {
  '': 'dashboard', invitation: 'studio', preview: 'preview', 'tickets/design': 'ticket',
  guests: 'guests', rsvp: 'rsvp', seating: 'seating', budget: 'budget', gifts: 'budget',
  analytics: 'analytics', reports: 'analytics', delivery: 'table', 'check-in': 'table',
  media: 'gallery', wishes: 'list', qr: 'qr',
};

const TEMPLATE_PREVIEW_PATHS = ['/templates/:id/preview', '/templates/:id/demo', '/templates/:id'];

export default function RouteLoadingSkeleton({ label }) {
  const { pathname } = useLocation();
  const eventRoute = matchPath('/app/events/:eventId/*', pathname);
  if (eventRoute && !matchPath('/app/events/new', pathname)) {
    const module = (eventRoute.params['*'] || '').replace(/\/+$/, '').toLowerCase();
    const layout = Object.hasOwn(EVENT_LAYOUTS, module) ? EVENT_LAYOUTS[module] : 'form';
    return <PageSkeleton layout={layout} label={label} />;
  }
  if (!matchPath('/templates/browse', pathname) && TEMPLATE_PREVIEW_PATHS.some(path => matchPath(path, pathname))) {
    return <LoadingRegion layout="public" label={label} />;
  }
  // Static marketing and auth chunks keep the document's active canvas.
  if (!/^\/(app|dashboard|w|i|preview|event|create|payments|templates\/browse)(\/|$)/.test(pathname)) {
    return <LoadingRegion layout="route" label={label} />;
  }
  const layout = /^\/(w|i|preview)\//.test(pathname) ? 'public'
    : /\/preview\/?$/.test(pathname) ? 'preview'
    : /\/(invitation|edit)\/?$/.test(pathname) ? 'studio'
    : /packages/.test(pathname) ? 'pricing'
    : /templates/.test(pathname) ? 'template'
    : /\/events\/new\/?$/.test(pathname) ? 'wizard'
    : /\/events\/?$/.test(pathname) ? 'event'
    : /^\/(?:app|dashboard)\/events\/\d+\/?$/.test(pathname) ? 'dashboard'
    : /\/guests\/?$/.test(pathname) ? 'guests'
    : /\/rsvp\/?$/.test(pathname) ? 'rsvp'
    : /\/seating\/?$/.test(pathname) ? 'seating'
    : /\/(gifts|budget)\/?$/.test(pathname) ? 'budget'
    : /\/notifications\/?$/.test(pathname) ? 'notifications'
    : /\/profile\/?$/.test(pathname) ? 'profile'
    : /\/(payments|delivery|check-in)\/?$/.test(pathname) ? 'table'
    : /\/(analytics|reports)\/?$/.test(pathname) ? 'analytics'
    : /media/.test(pathname) ? 'gallery' : 'form';
  return <PageSkeleton layout={layout} label={label} />;
}
