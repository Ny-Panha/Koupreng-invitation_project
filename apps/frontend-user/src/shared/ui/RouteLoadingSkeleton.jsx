import { useLocation } from 'react-router-dom';
import { PageSkeleton, LoadingRegion } from './LoadingState';

export default function RouteLoadingSkeleton() {
  const { pathname } = useLocation();
  // Static marketing and auth pages have no data-shaped fallback to impersonate.
  if (!/^\/(app|dashboard|w|i|preview|event|create|payments|templates\/browse)(\/|$)/.test(pathname)) {
    return <LoadingRegion layout="public" />;
  }
  const layout = /^\/(w|i|preview)\//.test(pathname) ? 'public'
    : /\/(invitation|edit|tickets\/design)\/?$/.test(pathname) ? 'studio'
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
  return <PageSkeleton layout={layout} />;
}
