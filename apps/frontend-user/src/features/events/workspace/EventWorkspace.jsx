import { PageSkeleton } from '@/shared/ui/LoadingState';
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Outlet, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { CalendarDays, ChevronRight, LayoutDashboard, Menu } from "lucide-react";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguageStore } from "@/stores/useLanguageStore";
import RouteLoadingSkeleton from "@/shared/ui/RouteLoadingSkeleton";
import { Skeleton } from "@/shared/ui/Skeleton";
import Modal from "@/shared/ui/Modal";
import { EventContext } from "./EventContext";
import { EVENT_MODULES, eventPath } from "./eventRoutes";
import { ALL_EVENT_LINKS, PRIMARY_EVENT_LINKS, moduleAllowed } from "./eventNavigationModel";
import { useEventNavigation } from "./useEventNavigation";
import { recentEventModule, rememberEventModule } from "./recentEventModule";
import EventNavigation from "./EventNavigation";
import "./EventWorkspace.css";

function VerifiedWorkspace({ eventId }) {
  const [state, setState] = useState({ loading: true, event: null, events: [], error: "" });
  const [retry, setRetry] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const menuTrigger = useRef(null);
  const mainPanel = useRef(null);
  const accessRevision = useRef(0);
  const registerNavigationTrigger = useCallback(node => { menuTrigger.current = node; }, []);
  const { user } = useAuth();
  const subject = String(user?.id || user?.userId || '');
  const [openedStudio, setOpenedStudio] = useState(false);
  const navigation = useEventNavigation(user?.id || user?.userId);
  const en = useLanguageStore(s => s.lang) === "en";
  const location = useLocation();
  const eventTitleSlot = useOutletContext();
  const navigate = useNavigate();
  const currentModule = location.pathname.slice(eventPath(eventId).length).replace(/^\/+|\/+$/g, "");
  const focusedStudio = currentModule === "invitation";
  const isPreview = currentModule === "preview";
  const overlay = !navigation.desktop || focusedStudio;

  useEffect(() => { setMobileDrawerOpen(false); }, [location.pathname, overlay]);
  useEffect(() => { if (mainPanel.current) mainPanel.current.scrollTop = 0; }, [location.pathname]);
  useEffect(() => {
    if (import.meta.env.MODE === "test" || globalThis.__vitest_worker__) return;
    if (currentModule !== "invitation") return;
    void import("@/features/events/workspace/EventInvitation").catch(() => {});
    void import("@/features/invitations/InvitationEditFeature").catch(() => {});
  }, [currentModule]);

  useEffect(() => {
    let active = true;
    if (!/^[1-9]\d*$/.test(eventId)) return;
    const requestedAccess = ++accessRevision.current;
    setState(current => ({ ...current, loading: true, event: null, access: null, error: "" }));
    Promise.all([invitationService.get(eventId), invitationService.listMine(), invitationService.access?.(eventId)?.catch(() => null)])
      .then(([event, events, access]) => {
        if (!event || String(event.id) !== eventId) throw new Error("Invalid event response");
        const eventList = Array.isArray(events) ? events : [];
        const summary = eventList.find(item => String(item.id) === eventId);
        // A newer access refresh can revoke permission while event detail loads.
        if (active) setState(current => ({ loading: false, subject, event: { ...event, coverUrl: summary?.coverUrl || null, coverSource: summary?.coverSource, invitationCoverUrl: summary?.invitationCoverUrl, templateThumbnailUrl: summary?.templateThumbnailUrl || event.templateThumbnailUrl }, events: eventList, access: requestedAccess === accessRevision.current ? access : current.access, error: "" }));
      })
      .catch(error => { if (active) setState({ loading: false, event: null, events: [], error: error.message, errorStatus: error.status }); });
    return () => { active = false; };
  }, [eventId, retry, subject]);

  useEffect(() => {
    let active = true;
    const refreshAccess = () => {
      if (!/^[1-9]\d*$/.test(eventId) || !invitationService.access) return;
      const requested = ++accessRevision.current;
      invitationService.access(eventId, { suppressAuthRedirect: true }).then(access => { if (active && requested === accessRevision.current) setState(current => ({ ...current, access })); })
        .catch(() => { if (active && requested === accessRevision.current) setState(current => ({ ...current, access: null })); });
    };
    window.addEventListener('focus', refreshAccess); window.addEventListener('koupreng:access-refresh', refreshAccess);
    const timer = setInterval(refreshAccess, 60_000);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', refreshAccess); window.removeEventListener('koupreng:access-refresh', refreshAccess); };
  }, [eventId, user?.id, user?.userId]);

  useEffect(() => {
    if (currentModule === 'invitation' && state.access && moduleAllowed('invitation', state.access.owner, state.access.permissions)) setOpenedStudio(true);
  }, [currentModule, state.access]);

  useEffect(() => {
    if (state.loading || ALL_EVENT_LINKS.some(item => moduleAllowed(item.path, state.access?.owner === true, state.access?.permissions))) return;
    setMobileDrawerOpen(false);
    const frame = requestAnimationFrame(() => document.getElementById('event-access-message')?.focus());
    return () => cancelAnimationFrame(frame);
  }, [state.loading, state.access]);

  useEffect(() => {
    if (state.subject !== subject || state.loading || !state.access) return;
    if (moduleAllowed(currentModule, state.access.owner, state.access.permissions)) {
      rememberEventModule(subject, eventId, currentModule);
    }
  }, [currentModule, eventId, state.subject, state.loading, state.access, subject]);

  if (!/^[1-9]\d*$/.test(eventId)) return (
    <main className="event-workspace workspace-page" role="alert">
      <div className="workspace-notice">
        {en ? "Choose a synchronized event to manage it." : "សូមជ្រើសរើសកម្មវិធីដែលបានរក្សាទុកលើម៉ាស៊ីនមេ។"}
        <div style={{ marginTop: "12px" }}>
          <Link to="/app/events" className="workspace-button primary">{en ? "My Events" : "កម្មវិធីរបស់ខ្ញុំ"}</Link>
        </div>
      </div>
    </main>
  );

  const pendingLabel = en ? 'Loading event workspace…' : 'កំពុងផ្ទុកទិន្នន័យកម្មវិធី…';
  if (state.loading || (state.event && state.subject !== subject)) return (
    focusedStudio
      ? <div className="event-workspace is-studio">
          <div id="invitation-studio-toolbar" className="studio-toolbar-mount" />
          <div className="event-workspace-content">
            <PageSkeleton layout="studio" label={pendingLabel} />
          </div>
        </div>
      : <main className={`event-workspace${navigation.collapsed ? ' is-collapsed' : ''}${isPreview ? ' is-preview' : ''}`}>
          {!overlay && <div className="event-workspace-sidebar event-workspace-sidebar--loading" aria-hidden="true">
            <Skeleton width="100%" height="4rem" />
            {PRIMARY_EVENT_LINKS.map(item => <Skeleton key={item.path} width="100%" height="2.75rem" />)}
          </div>}
          <div className="event-workspace-main">
            {!isPreview && <div className="event-route-context" aria-hidden="true"><Skeleton width="min(13rem, 70%)" /></div>}
            <RouteLoadingSkeleton label={pendingLabel} />
          </div>
        </main>
  );

  if (state.error) return (
    <main className="event-workspace workspace-page" role="alert">
      <div className="workspace-notice">
        <p>{en ? (state.errorStatus === 403 || /access denied|403|forbidden/i.test(state.error) ? "Access denied. Open an event you have permission to manage." : "This event could not be opened. Check your access or try again.") : "មិនអាចបើកកម្មវិធីនេះបានទេ។ សូមពិនិត្យសិទ្ធិរបស់អ្នក ឬព្យាយាមម្ដងទៀត។"}</p>
        <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
          <button type="button" className="workspace-button" onClick={() => setRetry(n => n + 1)}>
            {en ? "Try again" : "ព្យាយាមម្ដងទៀត"}
          </button>
          <Link to="/app/events" className="workspace-button primary">
            {en ? "My Events" : "កម្មវិធីរបស់ខ្ញុំ"}
          </Link>
        </div>
      </div>
    </main>
  );


  const owner = state.access?.owner === true;
  const allowed = path => moduleAllowed(path, owner, state.access?.permissions);
  const lastModule = recentEventModule(subject, eventId);
  const resumeModule = lastModule && allowed(lastModule) ? lastModule : null;
  const studioRecovery = currentModule === 'invitation' && openedStudio;
  if (!ALL_EVENT_LINKS.some(item => allowed(item.path)) && !studioRecovery) return <main id="event-access-message" tabIndex={-1} className="workspace-page" role="alert">
    <p>{en ? 'You do not have permission for this event section.' : 'អ្នកមិនមានសិទ្ធិចូលផ្នែកកម្មវិធីនេះទេ។'}</p>
    <Link className="workspace-button" to="/app/events">{en ? 'My Events' : 'កម្មវិធីរបស់ខ្ញុំ'}</Link>
  </main>;
  const activeItem = ALL_EVENT_LINKS.find(item => item.path === currentModule);
  const activeModuleLabel = activeItem?.[en ? "en" : "km"] || (en ? "Dashboard" : "ផ្ទាំងគ្រប់គ្រង");
  const ActiveIcon = activeItem?.Icon || LayoutDashboard;
  const events = state.events.some(item => String(item.id) === eventId) ? state.events : [state.event, ...state.events];
  const switchEvent = id => {
    if (events.some(item => String(item.id) === id)) navigate(eventPath(id, EVENT_MODULES.includes(currentModule) ? currentModule : ""));
  };
  const closeNavigation = () => {
    setMobileDrawerOpen(false);
    requestAnimationFrame(() => menuTrigger.current?.focus({ preventScroll: true }));
  };
  const navProps = { event: state.event, events, eventId, currentModule, en,
    collapsed: navigation.collapsed, groups: navigation.groups,
    onToggleGroup: navigation.toggleGroup, onToggleCollapsed: navigation.toggleCollapsed,
    onExpand: navigation.expand, onSwitch: switchEvent, onNavigate: () => setMobileDrawerOpen(false), allowed, features: state.access?.ownerFeatures,
  };

  return <EventContext.Provider value={{ eventId, event: state.event, events: state.events,
    access: state.access, isOwner: owner, resumeModule, can: permission => Boolean(state.access) && (owner || Boolean(state.access?.permissions?.includes(permission))),
    updateEvent: event => setState(current => ({ ...current, event: { ...current.event, ...event } })),
    openNavigation: () => setMobileDrawerOpen(true), navigationOpen: mobileDrawerOpen,
    registerNavigationTrigger,
  }}>
    {eventTitleSlot && state.event.title && createPortal(
      <span className="host-event-title" dir="auto" title={state.event.title}>{state.event.title}</span>,
      eventTitleSlot,
    )}
    <div className={`event-workspace${navigation.collapsed ? " is-collapsed" : ""}${navigation.manual ? " has-nav-preference" : ""}${focusedStudio ? " is-studio" : ""}${isPreview ? " is-preview" : ""}`}>
      {!focusedStudio && <a className="event-skip-link" href="#event-module-content">{en ? "Skip to event content" : "ទៅមាតិកាកម្មវិធី"}</a>}
      {!overlay && <aside className="event-workspace-sidebar"><EventNavigation {...navProps} /></aside>}
      <div className="event-workspace-main" ref={mainPanel}>
        {!focusedStudio && !isPreview && <header className="event-route-context" role="presentation"><nav className="event-breadcrumb" aria-label={en ? 'Event breadcrumb' : 'ទីតាំងកម្មវិធី'}>
          <Link className="event-breadcrumb-home" aria-label={en ? 'My Events' : 'កម្មវិធីរបស់ខ្ញុំ'} to="/app/events"><CalendarDays size={17} aria-hidden="true" /><span>{en ? 'My Events' : 'កម្មវិធីរបស់ខ្ញុំ'}</span></Link><ChevronRight className="event-breadcrumb-separator" size={14} aria-hidden="true" />
          {currentModule ? <><Link className="event-breadcrumb-event" title={state.event.title} to={eventPath(eventId)}>{state.event.title}</Link><ChevronRight className="event-breadcrumb-separator" size={14} aria-hidden="true" /><span className="event-breadcrumb-current" aria-current="page"><ActiveIcon size={16} aria-hidden="true" />{activeModuleLabel}</span></> : <span className="event-breadcrumb-event" aria-current="page" title={state.event.title}>{state.event.title}</span>}
        </nav>
        </header>}
        {focusedStudio && <div id="invitation-studio-toolbar" className="studio-toolbar-mount" />}
        <div className="event-workspace-content" id="event-module-content" tabIndex={-1}>{!allowed(currentModule) && !studioRecovery ? <div className="workspace-page" role="alert"><p>{en ? 'You do not have permission for this event section.' : 'អ្នកមិនមានសិទ្ធិចូលផ្នែកកម្មវិធីនេះទេ។'}</p><Link className="workspace-button" to={eventPath(eventId)}>{en ? 'Event overview' : 'ទិដ្ឋភាពកម្មវិធី'}</Link></div> : !owner && currentModule === '' ? <main className="workspace-page"><h1>{state.event.title}</h1><p>{en ? 'Shared event. Available tools follow your accepted team role and the owner’s current package.' : 'កម្មវិធីចែករំលែក។ ឧបករណ៍អាស្រ័យលើតួនាទីក្រុម និងកញ្ចប់បច្ចុប្បន្នរបស់ម្ចាស់។'}</p><p>{state.event.eventDate} · {state.event.venueName}</p><div className="workspace-actions">{ALL_EVENT_LINKS.filter(item => item.path && allowed(item.path)).map(item => <Link key={item.path} className="workspace-button" to={eventPath(eventId, item.path)}>{item[en ? 'en' : 'km']}</Link>)}</div></main> : <Suspense fallback={<RouteLoadingSkeleton />}><Outlet /></Suspense>}</div>
      </div>
      {overlay && !focusedStudio && <nav className="event-mobile-dock" aria-label={en ? 'Event shortcuts' : 'ផ្លូវកាត់កម្មវិធី'}>
        {PRIMARY_EVENT_LINKS.filter(item => item.path !== 'delivery' && allowed(item.path)).map(({ path, Icon, en: english, km }) => {
          const label = en ? english : km;
          const shortLabel = path === 'invitation' ? (en ? 'Studio' : 'ស្ទូឌីយោ') : path === 'rsvp' ? (en ? 'RSVP' : 'ឆ្លើយតប') : path === '' && !en ? 'ទិដ្ឋភាព' : label;
          const accessibleName = path === 'rsvp' && !en ? shortLabel : label.includes(shortLabel) ? label : shortLabel + ' · ' + label;
          return <Link key={path} to={eventPath(eventId, path)} aria-current={path === currentModule ? 'page' : undefined} aria-label={accessibleName}>
            <Icon size={20} aria-hidden="true" />
            <span>{shortLabel}</span>
          </Link>;
        })}
          <button type="button" ref={menuTrigger} className="event-mobile-nav-toggle" onClick={() => setMobileDrawerOpen(true)}
            aria-label={en ? "Tools: Toggle modules menu" : "ឧបករណ៍៖ បើកម៉ឺនុយមុខងារ"} aria-expanded={mobileDrawerOpen} aria-haspopup="dialog" aria-controls={mobileDrawerOpen ? "event-module-navigation" : undefined}>
            <Menu size={20} aria-hidden="true" /><span>{en ? 'Tools' : 'ឧបករណ៍'}</span>
          </button>
      </nav>}
    </div>
    <Modal isOpen={overlay && mobileDrawerOpen} onClose={closeNavigation} showHeader={false}
      ariaLabel={en ? "Event navigation" : "មុខងារកម្មវិធី"} className="workspace-dialog event-navigation-dialog" backdropClassName="event-navigation-backdrop">
      <EventNavigation {...navProps} overlay onClose={closeNavigation} />
    </Modal>
  </EventContext.Provider>;
}

export default function EventWorkspace() {
  const { eventId } = useParams();
  const { user } = useAuth();
  return <VerifiedWorkspace key={`${user?.id || user?.userId}:${eventId}`} eventId={eventId} />;
}
