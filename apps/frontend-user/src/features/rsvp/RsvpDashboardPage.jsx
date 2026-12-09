import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Download, Users, Armchair, Info } from "lucide-react";
import { useEventWorkspace } from "@/features/events/workspace/EventContext";
import { exportRsvpsToCsv } from "@/features/guests/model/guestCsvUtils";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { useRsvpDashboard } from "./hooks/useRsvpDashboard";
import { RsvpKpiCards } from "./components/RsvpKpiCards";
import { RsvpWishesWall } from "./components/RsvpWishesWall";
import { RsvpGuestTable } from "./components/RsvpGuestTable";
import { ErrorState, toast } from "@/shared/ui";
import RecordSummary from '@/shared/ui/RecordSummary';
import { responseDistribution } from './responseDistribution';
import "./RsvpDashboardPage.css";
import './RsvpExperience.css';

export default function RsvpDashboardPage() {
  const { eventId, invitationId = eventId } = useParams();
  const { text: t, lang } = useBackendMessages("rsvp");
  const en = lang === "en";
  const [query, setQuery] = useSearchParams();
  const statusFilter = ['ATTENDING', 'NOT_ATTENDING', 'MAYBE', 'PENDING'].includes(query.get('status')) ? query.get('status') : 'ALL';
  const workspace = useEventWorkspace();
  const canManageGuests = workspace?.access
    ? workspace.access.owner === true || Boolean(workspace.access.permissions?.includes("MANAGE_GUESTS"))
    : workspace?.isOwner !== false;
  const {
    invitation,
    search,
    setSearch,
    viewMode,
    setViewMode,
    loading,
    error,
    filteredRsvps,
    responseRows,
    wishesList,
    attendingCount,
    declinedCount,
    pendingCount,
    attendeeCount,
    load,
  } = useRsvpDashboard(invitationId, statusFilter);
  const setStatusFilter = status => {
    const next = new URLSearchParams(query);
    if (status === 'ALL') next.delete('status');
    else next.set('status', status);
    setQuery(next);
  };

  if (loading && !invitation) return <PageSkeleton layout="dashboard" />;

  if (error && !invitation) {
    return (
      <main className="dash-main" aria-busy={loading}>
        {loading && invitation && <LoadingRegion />}
        <div className="rsvp-page">
          <ErrorState message={t("loadError")} onRetry={load} />
        </div>
      </main>
    );
  }

  const backLink = invitationId
    ? `/app/events/${invitationId}/guests`
    : "/app/events";
  const distribution = responseDistribution(responseRows);
  const ledgerRows = [
    ['ATTENDING', en ? 'Attending' : 'ចូលរួម'],
    ['DECLINED', en ? 'Declined' : 'មិនចូលរួម'],
    ['MAYBE', en ? 'Maybe' : 'ប្រហែល'],
    ['PENDING', en ? 'Awaiting reply' : 'រង់ចាំការឆ្លើយតប'],
    ['UNKNOWN', en ? 'Unknown status' : 'មិនស្គាល់ស្ថានភាព'],
  ].map(([key,label]) => ({key:key === 'DECLINED' ? 'NOT_ATTENDING' : key,label,value:distribution[key],selectable:key !== 'UNKNOWN',tone:{ATTENDING:'success',DECLINED:'muted',MAYBE:'info',PENDING:'warning',UNKNOWN:'muted'}[key]}));

  return (
    <main className="dash-main" aria-busy={loading}>
        {loading && invitation && <LoadingRegion />}
      <div className="rsvp-page">
        <header className="rsvp-header">
          <div className="rsvp-header-info">
            <h1>{t("title")}</h1>
          </div>
          <div className="rsvp-actions">
            {filteredRsvps.length > 0 && (
              <button
                type="button"
                className="rsvp-back-btn"
                onClick={() => {
                  if (exportRsvpsToCsv(filteredRsvps, invitation?.title)) {
                    toast.success(en ? "RSVP list exported (CSV)" : "បាននាំចេញបញ្ជី RSVP (CSV)");
                  }
                }}
              >
                <Download size={17} aria-hidden="true" />
                <span>{en ? "Export CSV" : "នាំចេញ CSV"}</span>
              </button>
            )}
            <Link to={backLink} className="rsvp-back-btn">
              <Users size={18} aria-hidden="true" />
              <span>{t("guests")}</span>
            </Link>
          </div>
        </header>

        {error && <ErrorState message={t("loadError")} onRetry={load} />}

        {/* Summary KPI Cards */}
        <section className="rsvp-summary-layout" aria-label={en ? 'Attendance and responses' : 'វត្តមាន និងការឆ្លើយតប'}>
        <div className="rsvp-attendance-highlight">
          <Armchair size={24} strokeWidth={1.5} aria-hidden="true" />
          <strong>{attendeeCount == null ? t('unavailable') : attendeeCount.toLocaleString(en ? 'en-US' : 'km-KH')}</strong>
          <h2>{en ? 'Confirmed people' : 'អ្នកបានបញ្ជាក់ចូលរួម'}</h2>
          <details className="rsvp-metric-help"><summary><Info size={15} aria-hidden="true" />{en ? 'How this is counted' : 'របៀបរាប់'}</summary>
            <p>{attendeeCount == null ? t('countUnavailable') : (en ? 'Counts each person in a confirmed party, including accompanying guests.' : 'រាប់មនុស្សម្នាក់ៗក្នុងក្រុមដែលបានបញ្ជាក់ រួមទាំងអ្នកអមភ្ញៀវ។')}</p>
          </details>
        </div>
        <RsvpKpiCards
          attendingCount={attendingCount}
          declinedCount={declinedCount}
          pendingCount={pendingCount}
          wishesCount={wishesList.length}
          viewMode={viewMode}
          setViewMode={setViewMode}
          t={t}
        />
        </section>
        <details className="rsvp-records-disclosure">
          <summary>{en ? 'Response breakdown' : 'សង្ខេបការឆ្លើយតប'}</summary>
          <RecordSummary title={en ? 'Response records' : 'កំណត់ត្រាឆ្លើយតប'} rows={ledgerRows}
          actions={<details className="rsvp-metric-help"><summary><Info size={15} aria-hidden="true" />{en ? 'How rows are counted' : 'របៀបរាប់កំណត់ត្រា'}</summary>
            <p>{en ? 'Each row is a reply or an invited guest without a reply. Unlinked replies count separately.' : 'ជួរនីមួយៗជាការឆ្លើយតប ឬភ្ញៀវដែលមិនទាន់ឆ្លើយ។ ការឆ្លើយតបគ្មានតំណភ្ជាប់ត្រូវបានរាប់ដាច់ដោយឡែក។'}</p>
          </details>}
          selectedKey={statusFilter === 'ALL' ? undefined : statusFilter}
          onSelect={key => {setStatusFilter(statusFilter === key ? 'ALL' : key);setSearch('');setViewMode('TABLE');}} />
        </details>

        {/* Conditional: Wishes Wall View or Standard Table */}
        {viewMode === "WISHES" ? (
          <RsvpWishesWall wishesList={wishesList} setViewMode={setViewMode} t={t} lang={lang} />
        ) : (
          <RsvpGuestTable
            invitationId={invitationId}
            canManage={canManageGuests}
            onSaved={() => load({ background: true })}
            filteredRsvps={filteredRsvps}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            wishesListCount={wishesList.length}
            setViewMode={setViewMode}
            t={t}
            lang={lang}
          />
        )}
      </div>
    </main>
  );
}
