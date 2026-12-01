import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { Link, useParams } from "react-router-dom";
import { Download, Users, Armchair, ArrowUpRight } from "lucide-react";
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
  const workspace = useEventWorkspace();
  const canManageGuests = workspace?.access
    ? workspace.access.owner === true || Boolean(workspace.access.permissions?.includes("MANAGE_GUESTS"))
    : workspace?.isOwner !== false;
  const {
    invitation,
    statusFilter,
    setStatusFilter,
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
  } = useRsvpDashboard(invitationId);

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
  const chartRows = [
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
            <p className="rsvp-subtitle">{invitation?.title}</p>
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
          <h2>{en ? 'Confirmed attendees' : 'អ្នកបានបញ្ជាក់ចូលរួម'}</h2>
          <p>{en ? 'People expected, including guests in each confirmed party.' : 'ចំនួនមនុស្សដែលនឹងចូលរួម រួមទាំងអ្នកអមភ្ញៀវដែលបានបញ្ជាក់។'}</p>
          <Link to={backLink}>{t('guests')}<ArrowUpRight size={16} aria-hidden="true" /></Link>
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
        <p className="rsvp-count-context">{attendeeCount == null ? t('countUnavailable') : t('countContext', { count: attendeeCount })}</p>
        <RecordSummary title={en ? 'Response ledger' : 'បញ្ជីការឆ្លើយតប'} kind="donut" rows={chartRows}
          description={en ? 'Loaded RSVP rows plus invited guests without a linked reply. Unlinked replies remain separate records. Choose a status row to filter the list.' : 'កំណត់ត្រា RSVP ដែលបានផ្ទុក និងភ្ញៀវដែលមិនទាន់មានការឆ្លើយតប។ ការឆ្លើយតបមិនភ្ជាប់ភ្ញៀវនៅជាកំណត់ត្រាដាច់ដោយឡែក។ ជ្រើសជួរស្ថានភាពដើម្បីត្រងបញ្ជី។'}
          centerLabel={en ? 'Ledger rows' : 'ជួរកំណត់ត្រា'} selectedKey={statusFilter === 'ALL' ? undefined : statusFilter}
          onSelect={key => {setStatusFilter(statusFilter === key ? 'ALL' : key);setSearch('');setViewMode('TABLE');}} />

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
