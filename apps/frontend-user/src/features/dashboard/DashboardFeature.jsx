import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { ALL_EVENT_LINKS } from "@/features/events/workspace/eventNavigationModel";
import { useEventWorkspace } from "@/features/events/workspace/EventContext";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams, useParams } from "react-router-dom";



import { invitationService } from "@/features/invitations/api/invitationApi";
import { eventPath } from "@/features/events/workspace/eventRoutes";
import { eventStatus } from "@/features/events/workspace/eventNavigationModel";
import { EVENT_TYPES } from "@/features/events/onboarding/eventFields";
import EventIdentityArtwork from '@/features/events/components/EventIdentityArtwork';
import { CheckCircle2, Circle, ArrowRight, Eye, Palette, Users, ScanLine, Wallet, ChartColumn, CalendarDays, MapPin, Clock3, Send, QrCode, Heart, Sparkles, SlidersHorizontal, ChevronDown, Globe, Lock } from "lucide-react";
import { formatLocalDate } from "@/shared/utils/localDate";
import { loadServerDashboard, groupAmounts } from "./dashboardData";
import { currencyAmounts } from "@/features/budget/currencyTotals";
import { getDraft, getDraftBySlug, saveDraft } from "../../shared/storage/weddingStorage";
import { useBackendMessages } from "../../shared/i18n/useBackendMessages";
import { ErrorState } from "@/shared/ui";
import AnimatedKpiValue from "@/shared/charts/AnimatedKpiValue";
import "./DashboardPage.css";
import "./EventOverview.css";
import RsvpComposition, { CheckInProgress } from './RsvpComposition';
import DashboardAnalytics, { AttendanceTrendCard } from './DashboardAnalytics';
import EventTimelineSection from '@/features/events/workspace/EventTimelineSection';
import './EventCommandCenter.css';

function asList(val) {
  if (Array.isArray(val)) return val;
  if (Array.isArray(val?.data)) return val.data;
  if (Array.isArray(val?.items)) return val.items;
  if (Array.isArray(val?.content)) return val.content;
  return [];
}

function eventTitle(inv, lang = "km") {
  const title = String(inv?.title || "").trim();
  const normalized = title.toLowerCase();
  const isPlaceholder = !title
    || normalized === "fdfgf"
    || normalized === "ererer"
    || normalized.includes("wedding draft storage")
    || normalized === "new wedding invitation";
  if (!isPlaceholder) return title;
  if (inv?.groomName && inv?.brideName) return `${inv.groomName} & ${inv.brideName}`;
  return lang === "en" ? "Wedding Event" : "កម្មវិធីអាពាហ៍ពិពាហ៍";
}

export default function DashboardFeature() {
  const { lang, text } = useBackendMessages("dashboard");
  const { eventId: routeEventId } = useParams();
  const workspace = useEventWorkspace();

  const [copied, setCopied] = useState(false);
  const [selectedInvId, setSelectedInvId] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [actionError, setActionError] = useState("");

  const [state, setState] = useState({
    loading: true,
    error: "",
    invitations: [],
    selectedInvitation: null,
    guests: [],
    rsvps: [],
    rsvpSummary: null,
    budgetItems: [],
    gifts: [],
    notifications: [],
    checkInSummary: null,
  });

  const [clock, setClock] = useState(Date.now);

  const loadGeneration = useRef(0);
  const loadData = useCallback(async (targetId = null) => {
    const generation = ++loadGeneration.current;
    try {
      setState((prev) => ({ ...prev, loading: true, error: "" }));
      const invs = workspace?.event ? [workspace.event] : asList(await invitationService.listMine());
      if (generation !== loadGeneration.current) return;
      const allInvs = invs;

      const activeInv = targetId
        ? allInvs.find((i) => String(i.id || i.invitationId) === String(targetId)) || null
        : null;

      const invId = activeInv?.id || activeInv?.invitationId;
      const isNumericBackendId = Boolean(
        invId && invs.some((i) => (i.id || i.invitationId) == invId)
      );

      if (invId) {
        setSelectedInvId(invId);
        const data = isNumericBackendId ? await loadServerDashboard(invId)
          : { guests: [], rsvps: [], rsvpSummary: null, budgetItems: [], gifts: [], notifications: [], checkInSummary: null, dashboard: null };
        if (generation !== loadGeneration.current) return;

        setState({
          loading: false,
          error: "",
          invitations: allInvs,
          selectedInvitation: activeInv,
          ...data,
          budgetItems: asList(data.budgetItems),
          gifts: asList(data.gifts),
          notifications: asList(data.notifications),
        });
        return;
      }

      setState({
        loading: false,
        error: "",
        invitations: allInvs,
        selectedInvitation: null,
        guests: [],
        rsvps: [],
        rsvpSummary: null,
        budgetItems: [],
        gifts: [],
        notifications: [],
        checkInSummary: null,
      });
    } catch (err) {
      if (generation !== loadGeneration.current) return;
      setState((prev) => ({
        ...prev,
        ...([401, 403, 404].includes(err?.status ?? err?.response?.status) ? { selectedInvitation: null } : {}),
        loading: false,
        error: err.message || "Failed to load dashboard data.",
      }));
    }
  }, [workspace?.event]);

  const [searchParams] = useSearchParams();

  useEffect(() => {
    const targetId = routeEventId || searchParams.get("id") || searchParams.get("invitationId");
    setState((prev) => ({ ...prev, loading: true, selectedInvitation: null, error: "" }));
    loadData(targetId || null);
    return () => { loadGeneration.current += 1; };
  }, [loadData, searchParams, routeEventId]);

  const stats = useMemo(() => {
    const inv = state.selectedInvitation;
    // DashboardReportService counts persisted guest/RSVP records, not seats.
    const count = value => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
    const totalGuestsCount = count(state.dashboard?.totalGuests);
    const totalInvited = count(state.dashboard?.totalInvited);
    const rsvpYes = count(state.dashboard?.attending);
    const rsvpPending = count(state.dashboard?.pending);

    const expenseAmounts = groupAmounts(state.budgetItems, "actualCost");
    const estimatedAmounts = groupAmounts(state.budgetItems, "estimatedCost");
    const giftAmounts = groupAmounts(state.gifts, "amount");
    const hasBudget = [...Object.values(expenseAmounts), ...Object.values(estimatedAmounts)].some((amount) => amount > 0);

    const checkedInCount = count(state.checkInSummary?.checkedIn ?? state.checkInSummary?.totalCheckedIn);

    return {
      hasInvitation: !!inv,
      title:
        eventTitle(inv, lang),
      couple: inv?.groomName && inv?.brideName ? `${inv.groomName} & ${inv.brideName}` : "",
      eventDate: inv?.eventDate || inv?.weddingDate || "",
      venue: inv?.venueName || inv?.venue || inv?.location || "",
      slug: inv?.slug || "",
      status: inv?.status || (inv?.published ? "PUBLISHED" : "DRAFT"),
      visibility: inv?.visibility || "PRIVATE",
      id: inv?.id || inv?.invitationId,
      guestTotal: totalGuestsCount,
      totalInvited,
      rsvpYes,
      rsvpPending,
      checkedInCount,
      hasBudget,
      expenseAmounts,
      estimatedAmounts,
      giftAmounts,
      giftCount: state.gifts.length,
    };
  }, [lang, state]);

  const english = lang === "en";
  const label = (en, km) => english ? en : km;
  const invitation = state.selectedInvitation;
  const resume = ALL_EVENT_LINKS.find(item => workspace?.resumeModule === item.path);
  const publicationStatus = eventStatus(invitation, english);
  const preparation = [
    { done: Boolean(invitation?.title && stats.eventDate && stats.venue && invitation?.eventTime), module: "settings", title: label("Complete event details", "បំពេញព័ត៌មានកម្មវិធី") },
    { done: Boolean(invitation?.templateId || invitation?.templateCode), module: "invitation", title: label("Choose your invitation", "ជ្រើសរើសធៀបអញ្ជើញ") },
    { done: stats.status === "PUBLISHED", module: "invitation", title: label("Review and publish", "ពិនិត្យ និងផ្សព្វផ្សាយ") },
    { done: stats.guestTotal > 0, module: "guests", title: label("Add your guests", "បន្ថែមបញ្ជីភ្ញៀវ") },
    { done: Number(state.dashboard?.deliverySent) > 0, module: "delivery", title: label("Send invitations", "ផ្ញើធៀបអញ្ជើញ") },
    { done: stats.hasBudget, module: "budget", title: label("Set event budget", "រៀបចំគម្រោងថវិកា") },
  ];
  const nextStep = preparation.find(step => !step.done);
  const primaryAction = stats.status === "PUBLISHED"
    ? stats.guestTotal === 0
      ? { module: "guests", title: label("Add your guests", "បន្ថែមបញ្ជីភ្ញៀវ") }
      : Number(state.dashboard?.deliverySent) > 0
        ? { module: "rsvp", title: label("Track responses", "តាមដានការឆ្លើយតប") }
        : { module: "delivery", title: label("Share invitations", "ចែករំលែកធៀបអញ្ជើញ") }
    : nextStep || { module: "invitation", title: label("Continue editing", "បន្តកែសម្រួល") };

  const deliveryFailedCount = Number(state.dashboard?.deliveryFailed) || 0;
  const deliverySentCount = Number(state.dashboard?.deliverySent) || 0;
  const openedCount = Number(state.dashboard?.openedCount) || 0;
  const priorityActions = [];
  if (stats.status !== "PUBLISHED") {
    priorityActions.push({
      id: "publish",
      tone: "warning",
      module: "invitation",
      title: label("Invitation is still in draft", "ធៀបអញ្ជើញស្ថិតក្នុងសេចក្ដីព្រាងនៅឡើយ"),
      detail: label("Publish when your schedule and venue are ready so guests can open and RSVP.", "ផ្សព្វផ្សាយនៅពេលព័ត៌មានកម្មវិធីរួចរាល់ ដើម្បីឱ្យភ្ញៀវបើកមើល និងឆ្លើយតប។"),
      cta: label("Open Studio", "បើកស្ទូឌីយោ"),
    });
  }
  if (deliveryFailedCount > 0) {
    priorityActions.push({
      id: "delivery-failed",
      tone: "danger",
      module: "delivery",
      title: label(`${deliveryFailedCount} invitation deliveries failed`, `ការផ្ញើធៀបចំនួន ${deliveryFailedCount} មិនបានសម្រេច`),
      detail: label("Review guest contacts and resend failed invitations.", "ពិនិត្យព័ត៌មានទំនាក់ទំនងភ្ញៀវ និងផ្ញើម្ដងទៀត។"),
      cta: label("Review delivery", "ពិនិត្យការផ្ញើ"),
    });
  }
  if (stats.rsvpPending != null && stats.rsvpPending > 0) {
    priorityActions.push({
      id: "pending-rsvp",
      tone: "info",
      module: "rsvp",
      title: label(`${stats.rsvpPending} guests awaiting RSVP reply`, `ភ្ញៀវ ${stats.rsvpPending} នាក់មិនទាន់ឆ្លើយតប`),
      detail: label("Send polite follow-up reminders or update confirmed attendees.", "តាមដាន ឬផ្ញើសាររំលឹកដោយគួរសមទៅកាន់ភ្ញៀវដែលមិនទាន់ឆ្លើយតប។"),
      cta: label("Follow up", "តាមដានភ្ញៀវ"),
    });
  }
  if (stats.guestTotal === 0) {
    priorityActions.push({
      id: "add-guests",
      tone: "neutral",
      module: "guests",
      title: label("Guest list is empty", "មិនទាន់មានបញ្ជីភ្ញៀវ"),
      detail: label("Import contacts or add guests to generate personal links and QR passes.", "បន្ថែម ឬនាំចូលបញ្ជីភ្ញៀវ ដើម្បីបង្កើតតំណផ្ទាល់ខ្លួន និងកូដ QR។"),
      cta: label("Add guests", "បន្ថែមភ្ញៀវ"),
    });
  }

  const countdownTarget = stats.eventDate
    ? Date.parse(`${String(stats.eventDate).slice(0, 10)}T${invitation?.eventTime || "23:59:59"}`)
    : NaN;
  const hasCountdown = Number.isFinite(countdownTarget);
  const daysToGo = Math.floor((countdownTarget - clock) / 86_400_000);

  useEffect(() => {
    if (!hasCountdown) return undefined;
    const interval = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, [hasCountdown]);

  const handleCopyLink = async (slug) => {
    if (!slug) return;
    const url = `${window.location.origin}/w/${slug}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); }
    catch { setActionError(label("Could not copy the invitation link. Please try again.", "មិនអាចចម្លងតំណធៀបអញ្ជើញបានទេ។ សូមព្យាយាមម្ដងទៀត។")); }
  };

  const handlePublishToggle = async () => {
    if (!stats.id || publishing) return;
    const wasPublished = stats.status === "PUBLISHED";
    try {
      setPublishing(true);
      setActionError("");
      // Call the correct API: OFF→ON = publish, ON→OFF = unpublish
      if (wasPublished) {
        const updated = await invitationService.unpublish(stats.id);
        workspace?.updateEvent(updated);
      } else {
        return;
      }
      // Refresh from backend FIRST — this is the source of truth
      await loadData(stats.id);
      // THEN sync localStorage draft so /w/{slug} fallback sees correct status.
      // Without this, getDraftBySlug() returns a stale draft with published:true
      // and the public page renders the invitation even after unpublishing.
      const newStatus = wasPublished ? "UNPUBLISHED" : "PUBLISHED";
      const newPublished = !wasPublished;
      const localDraft = getDraft(stats.id) || (stats.slug ? getDraftBySlug(stats.slug) : null);
      if (localDraft) {
        saveDraft({ ...localDraft, status: newStatus, published: newPublished });
      }
    } catch (err) {
      // On failure: keep previous toggle position, show error
      setActionError(err?.response?.data?.message || err?.message || "Failed to update publication status.");
    } finally {
      setPublishing(false);
    }
  };

  const missingPublishLabel = (inv) => {
    if (!inv) return "";
    const eventType = String(inv.eventType || "").toUpperCase();
    if (!String(inv.title || "").trim()) return label("event title", "ចំណងជើងកម្មវិធី");
    if (!eventType) return label("event type", "ប្រភេទកម្មវិធី");
    if (!inv.eventDate) return label("event date", "កាលបរិច្ឆេទកម្មវិធី");
    if (!inv.eventTime) return label("event time", "ម៉ោងកម្មវិធី");
    if (!String(inv.venueName || "").trim()) return label("venue name", "ឈ្មោះទីតាំង");
    if (!String(inv.venueAddress || "").trim()) return label("venue address", "អាសយដ្ឋានទីតាំង");
    if (!String(inv.slug || "").trim()) return label("invitation link", "តំណធៀបអញ្ជើញ");
    if (eventType === "WEDDING" || eventType === "ENGAGEMENT") {
      if (!String(inv.groomName || "").trim()) return label("groom name", "ឈ្មោះកូនកំលោះ");
      if (!String(inv.brideName || "").trim()) return label("bride name", "ឈ្មោះកូនក្រមុំ");
    } else if (!String(inv.hostName || "").trim()) {
      return label("host name", "ឈ្មោះម្ចាស់កម្មវិធី");
    }
    return "";
  };

  const handleVisibilityChange = async (nextVisibility) => {
    if (!stats.id || publishing) return;
    try {
      setPublishing(true);
      setActionError("");
      let updated = await invitationService.updateVisibility(stats.id, nextVisibility);
      let publishNotice = "";
      if (nextVisibility === "PUBLIC" && stats.status !== "PUBLISHED") {
        const missingField = missingPublishLabel({ ...invitation, ...updated });
        if (missingField) {
          publishNotice = label(
            `Visibility set to Public. Add ${missingField} in Studio before publishing.`,
            `បានប្ដូរទៅ Public ហើយ — សូមបន្ថែម "${missingField}" នៅស្ទូឌីយោ មុនចុចផ្សព្វផ្សាយ។`
          );
        } else {
          try {
            updated = await invitationService.publish(stats.id);
          } catch (publishErr) {
            publishNotice = label(
              "Visibility set to Public. Complete required details in Studio before publishing.",
              "បានប្ដូរទៅ Public ហើយ — សូមបំពេញព័ត៌មានកម្មវិធីឱ្យគ្រប់នៅស្ទូឌីយោ មុនចុចផ្សព្វផ្សាយ។"
            );
            if (publishErr?.response?.data?.message && !/Publish requirements missing/i.test(publishErr.response.data.message)) {
              publishNotice = publishErr.response.data.message;
            }
          }
        }
      }
      if (updated) {
        workspace?.updateEvent(updated);
        setState((prev) => ({
          ...prev,
          selectedInvitation: prev.selectedInvitation ? { ...prev.selectedInvitation, ...updated } : updated,
          invitations: prev.invitations.map((item) =>
            String(item.id || item.invitationId) === String(stats.id) ? { ...item, ...updated } : item
          ),
        }));
      }
      const localDraft = getDraft(stats.id) || (stats.slug ? getDraftBySlug(stats.slug) : null);
      if (localDraft) {
        saveDraft({
          ...localDraft,
          visibility: updated?.visibility || nextVisibility,
          status: updated?.status || localDraft.status,
          published: (updated?.status || localDraft.status) === "PUBLISHED",
        });
      }
      if (publishNotice) setActionError(publishNotice);
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || label("Failed to update visibility.", "មិនអាចផ្លាស់ប្តូរ Public/Private បានទេ។"));
    } finally {
      setPublishing(false);
    }
  };

  if (state.loading && !state.selectedInvitation) return <main className="dash-main pe-dashboard-page"><header className="dash-page-header"><h1>{text("title")}</h1></header><PageSkeleton layout="dashboard" /></main>;
  if (state.error && !state.selectedInvitation) return <main className="dash-main pe-dashboard-page"><ErrorState message={state.error} onRetry={() => loadData(selectedInvId)} /></main>;
  if (!stats.hasInvitation) return <main className="workspace-page"><h1>{text("title")}</h1><Link className="workspace-button primary" to="/app/events">{text("viewList")}</Link></main>;
  const pendingPublishField = stats.status !== "PUBLISHED" ? missingPublishLabel(invitation) : "";
  const isDraftPublicBlocked = stats.status !== "PUBLISHED" && stats.visibility === "PUBLIC";

  return <main className="dash-main pe-dashboard-page event-overview overview-command-center" aria-busy={state.loading}>
    {state.loading && <LoadingRegion label={label("Refreshing…", "កំពុងធ្វើបច្ចុប្បន្នភាព…")} />}
    {state.error && <ErrorState message={state.error} onRetry={() => loadData(selectedInvId)} />}

    {actionError && <p className="workspace-notice" role="alert">{actionError}</p>}
    <section className="overview-hero" aria-label={label('Your celebration', 'កម្មវិធីរបស់អ្នក')}>
      <div className="overview-cover" aria-hidden="true">
        <EventIdentityArtwork event={invitation} alt="" loading="eager" useTemplateArtwork />
      </div>
      <div className="overview-hero-content">
        <div className="overview-event-labels">
          <span className={`event-status-pill badge-${publicationStatus.tone}`}>{publicationStatus.label}</span>
          <span className={`overview-visibility-pill${stats.visibility === "PUBLIC" ? " is-public" : ""}`}>
            {stats.visibility === "PUBLIC"
              ? <><Globe size={12} aria-hidden="true" />{label("Public", "សាធារណៈ")}</>
              : <><Lock size={12} aria-hidden="true" />{stats.visibility === "PASSWORD_PROTECTED" ? label("Password", "មានពាក្យសម្ងាត់") : label("Private", "ឯកជន")}</>}
          </span>
          <span className="workspace-muted">{EVENT_TYPES.find(type => type[0] === invitation.eventType)?.[english ? 2 : 1]}</span>
        </div>
        <h1>{stats.title}</h1>
        {stats.couple && !stats.title.includes(stats.couple) && (
          <p className="overview-couple-names">
            <Heart size={14} aria-hidden="true" />
            <span>{stats.couple}</span>
          </p>
        )}
        <div className="overview-event-meta">
          <span>
            <CalendarDays size={16} aria-hidden="true" />
            {formatLocalDate(stats.eventDate, english ? "en-US" : "km-KH")}
            {invitation.eventTime && ` \u00b7 ${invitation.eventTime.slice(0,5)}`}
          </span>
          {stats.venue && (
            <span>
              <MapPin size={16} aria-hidden="true" />
              {stats.venue}
            </span>
          )}
        </div>
        {hasCountdown && countdownTarget > clock && (
          <p className="workspace-muted overview-countdown-pill">
            <Sparkles size={13} aria-hidden="true" />
            <span>{daysToGo.toLocaleString(english ? "en-US" : "km-KH")} {label("days to go", "ថ្ងៃទៀតដល់កម្មវិធី")}</span>
          </p>
        )}
        {hasCountdown && countdownTarget <= clock && (
          <p className="workspace-muted overview-countdown-pill is-past">
            <span>{label(stats.status === 'COMPLETED' ? "Event completed" : "Date passed", "កាលបរិច្ឆេទបានកន្លងផុត")}</span>
          </p>
        )}
        <div className="overview-actions">
          <Link className="workspace-button primary" to={eventPath(stats.id, primaryAction.module)}>{primaryAction.title}<ArrowRight size={17} aria-hidden="true" /></Link>
          <Link className="workspace-button" to={eventPath(stats.id, "preview")}>
            <Eye size={18} />
            {label("Preview", "មើលជាមុន")}
          </Link>
          {resume && resume.path !== primaryAction.module && <Link className="workspace-button" to={eventPath(stats.id, resume.path)}>
            {label('Resume', 'បន្ត')} {label(resume.en, resume.km)}
          </Link>}
          {primaryAction.module !== "invitation" && (
            <Link className="workspace-button" to={eventPath(stats.id, "invitation")}>
              <Palette size={18} />
              {text("edit")}
            </Link>
          )}
        </div>
        <div className="overview-visibility-bar" role="group" aria-label={label("Invitation visibility", "ភាពមើលឃើញធៀបអញ្ជើញ")}>
          <button
            type="button"
            className={`overview-vis-btn${stats.visibility === "PUBLIC" ? " is-active" : ""}`}
            aria-pressed={stats.visibility === "PUBLIC"}
            disabled={publishing}
            onClick={() => handleVisibilityChange("PUBLIC")}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{label("Public", "សាធារណៈ")}</span>
          </button>
          <button
            type="button"
            className={`overview-vis-btn${stats.visibility !== "PUBLIC" ? " is-active" : ""}`}
            aria-pressed={stats.visibility !== "PUBLIC"}
            disabled={publishing}
            onClick={() => handleVisibilityChange("PRIVATE")}
          >
            <Lock size={14} aria-hidden="true" />
            <span>{label("Private", "ឯកជន")}</span>
          </button>
        </div>
        {isDraftPublicBlocked && (
          <p className="overview-visibility-note">
            <span>
              {pendingPublishField
                ? label(
                    `Public link /w/${stats.slug || ""} is not live yet (still Draft — missing ${pendingPublishField}).`,
                    `តំណ /w/${stats.slug || ""} មិនទាន់បើកបានទេ ព្រោះធៀបនៅជា «ព្រាង» (ខ្វះ៖ ${pendingPublishField})។`
                  )
                : label(
                    `Public link /w/${stats.slug || ""} is not live yet until you publish.`,
                    `តំណ /w/${stats.slug || ""} មិនទាន់បើកបានទេ រហូតដល់អ្នកចុច «ផ្សព្វផ្សាយ»។`
                  )}
            </span>{" "}
            <Link to={eventPath(stats.id, "invitation")}>
              {label("Complete & publish", "បំពេញ និងផ្សព្វផ្សាយ")}
            </Link>
          </p>
        )}
        <details className="overview-publication-controls">
          <summary>
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>{label("Publication settings", "ការកំណត់ការផ្សព្វផ្សាយ")}</span>
            <ChevronDown size={14} className="overview-pub-chevron" aria-hidden="true" />
          </summary>
          <div className="overview-publication">
            {stats.status === "PUBLISHED" ? (
              <button type="button" className="workspace-button" onClick={handlePublishToggle} disabled={publishing}>
                {publishing ? label("Updating…", "កំពុងកែប្រែ…") : label("Unpublish invitation", "ផ្អាកផ្សាយធៀបអញ្ជើញ")}
              </button>
            ) : (
              <Link className="workspace-button" to={eventPath(stats.id, "invitation")}>
                {label("Review and publish", "ពិនិត្យ និងផ្សព្វផ្សាយ")}
              </Link>
            )}
            {stats.status === "PUBLISHED" && stats.slug && (
              <button className="workspace-button" onClick={() => handleCopyLink(stats.slug)}>
                {copied ? text("copied") : text("copyLink")}
              </button>
            )}
          </div>
        </details>
      </div>
    </section>
    {(priorityActions.length > 0 || deliverySentCount > 0 || openedCount > 0) && (
      <section className="workspace-section overview-priority-center" aria-label={label("Command center actions", "មជ្ឈមណ្ឌលសកម្មភាពសំខាន់ៗ")}>
        <div className="workspace-section-heading">
          <h2>{label("Action center", "សកម្មភាពអាទិភាព")}</h2>
          {(deliverySentCount > 0 || openedCount > 0) && (
            <div className="overview-delivery-pills">
              <span>{label(`${deliverySentCount} sent`, `បានផ្ញើ ${deliverySentCount}`)}</span>
              <span>{label(`${openedCount} opened`, `បានបើកមើល ${openedCount}`)}</span>
            </div>
          )}
        </div>
        {priorityActions.length > 0 && (
          <ul className="overview-priority-list">
            {priorityActions.map((item) => (
              <li key={item.id} className={`overview-priority-item tone-${item.tone}`}>
                <div className="overview-priority-copy">
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
                <Link className="workspace-button" to={eventPath(stats.id, item.module)}>
                  {item.cta}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    )}
    <section className="overview-metrics" aria-label={label("Event activity", "សកម្មភាពកម្មវិធី")}>
      <Link to={eventPath(stats.id, "guests")} className="overview-metric-card">
        <div className="overview-metric-heading">
          <span>{text("statGuests") || label("Guests", "ភ្ញៀវ")}</span>
          <Users size={20} aria-hidden="true" />
        </div>
        <strong>
          <AnimatedKpiValue value={stats.guestTotal} lang={lang} fallback={label("Unavailable", "មិនមានទិន្នន័យ")} />
        </strong>
        <span className="overview-metric-sub">
          {stats.totalInvited !== null && stats.guestTotal > 0
            ? `${stats.totalInvited} ${label("total invited", "នាក់បានអញ្ជើញ")}`
            : stats.guestTotal === 0 ? label("No guests yet", "មិនទាន់មានភ្ញៀវ") : label("Invited count unavailable", "មិនមានចំនួនភ្ញៀវអញ្ជើញ")}
        </span>
      </Link>
      <Link to={eventPath(stats.id, "rsvp")} className="overview-metric-card">
        <div className="overview-metric-heading">
          <span>{label("Attending RSVPs", "RSVP បញ្ជាក់ចូលរួម")}</span>
          <CheckCircle2 className="overview-metric-icon" size={20} aria-hidden="true" />
        </div>
        <strong>
          <AnimatedKpiValue value={stats.rsvpYes} lang={lang} fallback={label("Unavailable", "មិនមានទិន្នន័យ")} />
        </strong>
      </Link>
      <Link to={eventPath(stats.id, "rsvp")} className="overview-metric-card">
        <div className="overview-metric-heading">
          <span>{label("Pending responses", "រង់ចាំការឆ្លើយតប")}</span>
          <Clock3 className="overview-metric-icon" size={20} aria-hidden="true" />
        </div>
        <strong>
          <AnimatedKpiValue value={stats.rsvpPending} lang={lang} fallback={label("Unavailable", "មិនមានទិន្នន័យ")} />
        </strong>
      </Link>
      <Link to={eventPath(stats.id, "check-in")} className="overview-metric-card">
        <div className="overview-metric-heading">
          <span>{label("Checked in", "បានចូលរួម")}</span>
          <ScanLine className="overview-metric-icon" size={20} aria-hidden="true" />
        </div>
        <strong>
          <AnimatedKpiValue value={stats.checkedInCount} lang={lang} fallback={label("Unavailable", "មិនមានទិន្នន័យ")} />
        </strong>
      </Link>
    </section>
    {(state.budgetItems.length > 0 || state.gifts.length > 0) && <section className="overview-finance" aria-label={label('Recorded finances', 'ហិរញ្ញវត្ថុដែលបានកត់ត្រា')}>
      {state.budgetItems.length > 0 && (
        <Link to={eventPath(stats.id, "budget")} className="overview-metric-card">
          <div className="overview-metric-heading">
            <span>{text("statBudget")}</span>
            <Wallet size={20} aria-hidden="true" />
          </div>
          <strong>{currencyAmounts(stats.expenseAmounts)}</strong>
          <span className="overview-metric-sub">{label("Recorded expenses", "ការចំណាយកត់ត្រា")}</span>
        </Link>
      )}
      {state.gifts.length > 0 && (
        <Link to={eventPath(stats.id, "gifts")} className="overview-metric-card">
          <div className="overview-metric-heading">
            <span>{text("statGifts")}</span>
            <Heart size={20} aria-hidden="true" />
          </div>
          <strong>{currencyAmounts(stats.giftAmounts)}</strong>
          <span className="overview-metric-sub">{stats.giftCount} {label("gifts recorded", "ចំណងដៃកត់ត្រា")}</span>
        </Link>
      )}
    </section>}
      <div className="workspace-section overview-preparation">
        <div className="workspace-section-heading">
          <h2>{stats.status === "PUBLISHED" ? label("Next steps", "ជំហានបន្ទាប់") : label("Prepare your celebration", "រៀបចំកម្មវិធីរបស់អ្នក")}</h2>
          <span className="overview-preparation-count" aria-label={label("Completed tasks", "កិច្ចការរួចរាល់")}>{preparation.filter(step => step.done).length}/{preparation.length}</span>
        </div>
        <div className="overview-preparation-meter" aria-hidden="true">
          <span style={{ width: `${Math.round((preparation.filter(step => step.done).length / preparation.length) * 100)}%` }} />
        </div>
        <ol className="overview-checklist">
          {(stats.status === "PUBLISHED" ? [...preparation.slice(3), ...preparation.slice(0, 3)] : preparation).map(step => (
            <li key={step.module + step.title} className={step.done ? "is-done" : ""}>
              {step.done ? <CheckCircle2 size={22} aria-label={label("Complete", "រួចរាល់")} /> : <Circle size={22} aria-label={label("To do", "ត្រូវធ្វើ")} />}
              <Link to={eventPath(stats.id, step.module)}>{step.title}<ArrowRight size={16} aria-hidden="true" /></Link>
            </li>
          ))}
        </ol>
      </div>
      <div className="workspace-section overview-shortcuts">
        <h2>{label("Plan the event day", "រៀបចំថ្ងៃកម្មវិធី")}</h2>
        <div className="overview-tool-grid">
          {[
            ["delivery", Send, label("Delivery", "ការផ្ញើធៀបអញ្ជើញ")],
            ["tickets/design", Palette, label("Digital tickets", "កាតឌីជីថល")],
            ["check-in", ScanLine, label("Check-in", "កត់ត្រាវត្តមាន")],
            ["seating", Users, label("Seating", "រៀបកៅអី")],
            ["budget", Wallet, label("Budget", "គម្រោងថវិកា")],
            ["qr", QrCode, label("QR Check-in", "កូដ QR")],
            ["wishes", Heart, label("Wishes", "ពាក្យជូនពរ")],
          ].map(([module, Icon, title]) => (
            <Link key={module} to={eventPath(stats.id, module)}>
              <Icon size={20} aria-hidden="true" />
              <span>{title}</span>
            </Link>
          ))}
        </div>
      </div>
    <details className="workspace-section overview-disclosure">
      <summary>{label('Analytics', 'ការវិភាគ')}</summary>
      <div className="overview-disclosure-content">
    <AttendanceTrendCard eventId={stats.id} access={workspace?.access} en={english} />
    <RsvpComposition dashboard={state.dashboard} en={english} eventId={stats.id} />
    <CheckInProgress summary={state.checkInSummary} en={english} eventId={stats.id} />
    <DashboardAnalytics stats={stats} dashboard={state.dashboard} budgetItems={state.budgetItems} gifts={state.gifts} en={english} eventId={stats.id} />
      </div>
    </details>
    <details className="workspace-section overview-disclosure">
      <summary>{label('Timeline and activity', 'កាលវិភាគ និងសកម្មភាព')}</summary>
      <div className="overview-disclosure-content">
    <EventTimelineSection invitation={invitation} eventId={stats.id} en={english} />
    {state.notifications.length > 0 && (
      <section className="workspace-section overview-notifications">
        <div className="workspace-section-heading">
          <h2>{text("notificationsTitle")}</h2>
          <Link to="/app/notifications" className="workspace-button">{text("notificationsViewAll")}</Link>
        </div>
          <ul className="overview-activity">
            {state.notifications.slice(0, 4).map((notification, index) => (
              <li key={notification.id || index}>
                <strong>{notification.title || notification.message}</strong>
                {notification.title && <p>{notification.message}</p>}
              </li>
            ))}
          </ul>
        <Link className="overview-report-link" to={eventPath(stats.id, "reports")}>
          <ChartColumn size={18} />
          {label("View event report", "មើលរបាយការណ៍កម្មវិធី")}
        </Link>
      </section>
    )}
      </div>
    </details>
  </main>;
}
