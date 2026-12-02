import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DataChart from '@/shared/charts/DataChart';
import AccessFailureState from '@/shared/access/AccessFailureState';
import { chartValue, isFiniteNonNegativeInt } from '@/shared/charts/chartFormat';
import { eventPath } from '@/features/events/workspace/eventRoutes';
import {
  cambodiaRange,
  loadAttendanceAnalytics,
  summarizeBudgetByCurrency,
  summarizeGiftsByCurrency,
} from './dashboardData';

const RANGE_OPTIONS = [7, 14, 30, 90];

export function AttendanceTrendCard({ eventId, access, en }) {
  const [rangeDays, setRangeDays] = useState(30);
  const [view, setView] = useState('trend');
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ loading: true, data: null, error: null });

  const isNumericEvent = Boolean(eventId && /^[1-9]\d*$/.test(String(eventId)));
  const missingPermission = Boolean(access && access.owner !== true && !access.permissions?.includes('VIEW_REPORTS'));
  const missingFeature = Boolean(access && Array.isArray(access.ownerFeatures) && !access.ownerFeatures.includes('ADVANCED_ANALYTICS'));
  const blockedLocally = !isNumericEvent || missingPermission || missingFeature || access === null;

  const reload = useCallback(() => setRetry((n) => n + 1), []);

  useEffect(() => {
    if (blockedLocally) {
      setState({ loading: false, data: null, error: null });
      return undefined;
    }
    const request = new AbortController();
    const range = cambodiaRange(rangeDays);
    setState((prev) => ({ ...prev, loading: true, error: null }));
    loadAttendanceAnalytics(eventId, range, request.signal)
      .then((data) => {
        if (!request.signal.aborted) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (!request.signal.aborted) setState({ loading: false, data: null, error });
      });
    return () => request.abort();
  }, [eventId, rangeDays, retry, blockedLocally]);

  const analyticsPath = eventId ? eventPath(eventId, 'analytics') : 'analytics';
  const days = useMemo(() => (Array.isArray(state.data?.days) ? state.data.days : []), [state.data]);

  const hasActivity = useMemo(
    () => days.some((day) => day.guestRecordsCreated > 0 || day.latestRsvpRecords > 0 || day.activeCheckInRecords > 0),
    [days],
  );

  const trendCategories = useMemo(
    () => days.map((day) => ({ key: day.date, date: day.date, label: day.date })),
    [days],
  );

  const trendSeries = useMemo(() => [
    {
      key: 'guestRecordsCreated',
      label: en ? 'Guests added' : 'ភ្ញៀវបន្ថែមថ្មី',
      tone: 'info',
      data: days.map((day) => day.guestRecordsCreated),
    },
    {
      key: 'latestRsvpRecords',
      label: en ? 'Latest RSVPs' : 'RSVP ចុងក្រោយ',
      tone: 'gold',
      data: days.map((day) => day.latestRsvpRecords),
    },
    {
      key: 'activeCheckInRecords',
      label: en ? 'Active check-ins' : 'វត្តមានសកម្ម',
      tone: 'success',
      data: days.map((day) => day.activeCheckInRecords),
    },
  ], [days, en]);

  const rsvpSeries = useMemo(() => [
      {
        key: 'attendingRecords',
        label: en ? 'Attending' : 'ចូលរួម',
        tone: 'success',
        data: days.map((day) => day.attendingRecords),
      },
      {
        key: 'maybeRecords',
        label: en ? 'Maybe' : 'ប្រហែល',
        tone: 'info',
        data: days.map((day) => day.maybeRecords),
      },
      {
        key: 'declinedRecords',
        label: en ? 'Declined' : 'មិនចូលរួម',
        tone: 'muted',
        data: days.map((day) => day.declinedRecords),
      },
    ], [days, en]);

  if (!isNumericEvent) return null;

  return (
    <section
      className="workspace-section overview-analytics-card overview-trend"
      aria-label={en ? 'Attendance & RSVP timeline' : 'ដំណើរការចូលរួម និង RSVP តាមកាលបរិច្ឆេទ'}
      data-source="GET /api/v1/invitations/:id/analytics"
      aria-busy={state.loading}
    >
      <div className="overview-chart-toolbar">
        <div>
          <h2>{en ? 'Attendance & RSVP timeline' : 'ដំណើរការចូលរួម និង RSVP តាមកាលបរិច្ឆេទ'}</h2>
          <p className="overview-chart-subtitle">
            {state.data
              ? `${state.data.from} – ${state.data.to} · ${state.data.timezone} (UTC+07)`
              : (en ? 'Dated guest, RSVP, and check-in facts in Cambodia time (UTC+07).' : 'ទិន្នន័យភ្ញៀវ RSVP និងវត្តមានតាមកាលបរិច្ឆេទ (UTC+07)។')}
          </p>
        </div>
        <div className="overview-chart-toolbar-actions">
          {!blockedLocally && !state.error && (
            <>
              <div className="overview-segmented" role="group" aria-label={en ? 'Date window' : 'រយៈពេល'}>
                {RANGE_OPTIONS.map((optionDays) => (
                  <button
                    key={optionDays}
                    type="button"
                    aria-pressed={rangeDays === optionDays}
                    onClick={() => setRangeDays(optionDays)}
                  >
                    {en ? `${optionDays}D` : `${optionDays} ថ្ងៃ`}
                  </button>
                ))}
              </div>
              <div className="overview-segmented" role="group" aria-label={en ? 'Chart view' : 'ទម្រង់ក្រាហ្វ'}>
                <button type="button" aria-pressed={view === 'trend'} onClick={() => setView('trend')}>
                  {en ? 'Activity trend' : 'និន្នាការ'}
                </button>
                <button type="button" aria-pressed={view === 'daily-rsvp'} onClick={() => setView('daily-rsvp')}>
                  {en ? 'Daily RSVPs' : 'RSVP ប្រចាំថ្ងៃ'}
                </button>
              </div>
            </>
          )}
          <Link to={analyticsPath} className="workspace-text-link">
            {en ? 'Full analytics' : 'វិភាគលម្អិត'}
          </Link>
        </div>
      </div>

      {access === null ? (
        <p className="overview-chart-notice" role="status">{en ? 'Event access could not be verified.' : 'មិនអាចផ្ទៀងផ្ទាត់សិទ្ធិកម្មវិធីបាន។'}</p>
      ) : missingPermission ? (
        <p className="overview-chart-notice" role="status">
          {en
            ? 'Daily attendance timeline requires report viewing permission on this event.'
            : 'ការមើលទិន្នន័យប្រចាំថ្ងៃត្រូវការសិទ្ធិមើលរបាយការណ៍លើកម្មវិធីនេះ។'}
        </p>
      ) : missingFeature ? (
        <div className="overview-chart-notice" role="status">
          <p>
            {en
              ? 'Dated attendance analytics is available on plans with Advanced Analytics.'
              : 'ទិន្នន័យវិភាគប្រចាំថ្ងៃមាននៅក្នុងកញ្ចប់ដែលរួមបញ្ចូលមុខងារវិភាគកម្រិតខ្ពស់។'}
          </p>
          {access?.owner === true && (
            <Link to="/app/packages" className="workspace-button">
              {en ? 'View packages' : 'មើលកញ្ចប់'}
            </Link>
          )}
        </div>
      ) : state.error ? (
        <AccessFailureState error={state.error} feature="ADVANCED_ANALYTICS" permission="VIEW_REPORTS" onRetry={reload} />
      ) : state.loading && !state.data ? (
        <div className="kp-chart-loading" role="status">
          {en ? 'Loading dated attendance analytics…' : 'កំពុងផ្ទុកទិន្នន័យវិភាគប្រចាំថ្ងៃ…'}
        </div>
      ) : !hasActivity ? (
        <div className="kp-chart-empty" role="status">
          {en ? `No dated guest, RSVP, or check-in activity in the last ${rangeDays} days.` : `មិនមានសកម្មភាពភ្ញៀវ RSVP ឬវត្តមានក្នុងរយៈពេល ${rangeDays} ថ្ងៃចុងក្រោយទេ។`}
        </div>
      ) : view === 'daily-rsvp' ? (
        <DataChart
          kind="stacked-bar"
          transitionKey={`analytics-rsvp-${rangeDays}`}
          title={en ? 'Daily RSVP breakdown' : 'ការបែងចែក RSVP ប្រចាំថ្ងៃ'}
          description={en ? 'Latest RSVP statuses grouped by Cambodia calendar date.' : 'ស្ថានភាព RSVP ចុងក្រោយតាមកាលបរិច្ឆេទកម្ពុជា។'}
          categories={trendCategories}
          series={rsvpSeries}
          emptyMessage={en ? 'No dated RSVP responses in this window.' : 'មិនមានការឆ្លើយតប RSVP ក្នុងរយៈពេលនេះទេ។'}
          methodNote={en
            ? 'Source: server RSVP rows linked to guests. Editing an RSVP moves it to its latest response date.'
            : 'ប្រភព៖ កំណត់ត្រា RSVP ភ្ជាប់នឹងភ្ញៀវលើម៉ាស៊ីនមេ។ ការកែ RSVP ផ្លាស់ទៅថ្ងៃឆ្លើយតបចុងក្រោយ។'}
        />
      ) : (
        <DataChart
          kind="line"
          transitionKey={`analytics-trend-${rangeDays}`}
          title={en ? 'Daily activity trend' : 'និន្នាការសកម្មភាពប្រចាំថ្ងៃ'}
          description={en ? 'Guest records created, latest RSVPs, and active check-ins per day.' : 'ភ្ញៀវបន្ថែមថ្មី RSVP ចុងក្រោយ និងវត្តមានសកម្មប្រចាំថ្ងៃ។'}
          categories={trendCategories}
          series={trendSeries}
          methodNote={en
            ? 'Source: server guest rows, current linked RSVPs, and active check-ins in Asia/Phnom_Penh.'
            : 'ប្រភព៖ កំណត់ត្រាភ្ញៀវ RSVP បច្ចុប្បន្ន និងវត្តមានសកម្មក្នុងម៉ោងកម្ពុជា។'}
        />
      )}
    </section>
  );
}

function CurrencyFinancialChart({ currency, budgetItems, gifts, estimated, expense, giftTotal, en, eventId }) {
  const lang = en ? 'en' : 'km';
  const otherCurrency = currency === 'USD' ? 'KHR' : 'USD';

  const budgetSummary = useMemo(
    () => summarizeBudgetByCurrency(budgetItems, currency, en),
    [budgetItems, currency, en],
  );
  const giftSummary = useMemo(
    () => summarizeGiftsByCurrency(gifts, currency),
    [gifts, currency],
  );

  const hasBudgetInCurrency = budgetSummary.hasItems;
  const hasGiftsInCurrency = giftSummary.hasItems;
  const hasAny = hasBudgetInCurrency || hasGiftsInCurrency;

  const overviewRows = useMemo(() => [
    hasBudgetInCurrency && Number.isFinite(estimated)
      ? { key: `${currency}-est`, label: en ? 'Estimated budget' : 'ថវិកាប៉ាន់ស្មាន', value: estimated, tone: 'info' }
      : null,
    hasBudgetInCurrency && Number.isFinite(expense)
      ? { key: `${currency}-exp`, label: en ? 'Actual spent' : 'ចំណាយជាក់ស្ដែង', value: expense, tone: 'warning' }
      : null,
    hasGiftsInCurrency && Number.isFinite(giftTotal)
      ? { key: `${currency}-gift`, label: en ? 'Owner-recorded gifts' : 'ចំណងដៃកត់ត្រា', value: giftTotal, tone: 'success' }
      : null,
  ].filter(Boolean), [hasBudgetInCurrency, hasGiftsInCurrency, estimated, expense, giftTotal, currency, en]);

  const canShowCategories = budgetSummary.categories.length > 0;
  const canShowUtilization = hasBudgetInCurrency && Number.isFinite(estimated) && estimated > 0 && Number.isFinite(expense);
  const canShowGiftTimeline = giftSummary.timelineRows.length > 1 && giftSummary.unavailableDayCount === 0;

  const availableViews = useMemo(() => {
    const views = ['overview'];
    if (canShowCategories) views.push('categories');
    if (canShowUtilization) views.push('utilization');
    if (canShowGiftTimeline) views.push('gifts');
    return views;
  }, [canShowCategories, canShowUtilization, canShowGiftTimeline]);

  const [selectedView, setSelectedView] = useState('overview');
  const activeView = availableViews.includes(selectedView) ? selectedView : 'overview';

  if (!hasAny) return null;

  const categoryNames = budgetSummary.categories.map((entry) => ({
    key: entry.category,
    label: entry.category,
  }));
  const hasOverrun = budgetSummary.categories.some((entry) => entry.overrun > 0);
  const categorySeries = [
    {
      key: `${currency}-within`,
      label: en ? 'Spent within plan' : 'ចំណាយក្នុងគម្រោង',
      tone: 'action',
      data: budgetSummary.categories.map((entry) => entry.withinBudget),
    },
    {
      key: `${currency}-remaining`,
      label: en ? 'Remaining plan' : 'ថវិកានៅសល់',
      tone: 'info',
      data: budgetSummary.categories.map((entry) => entry.remaining),
    },
    ...(hasOverrun ? [{
      key: `${currency}-overrun`,
      label: en ? 'Over budget' : 'លើសថវិកា',
      tone: 'danger',
      data: budgetSummary.categories.map((entry) => entry.overrun),
    }] : []),
  ];

  const missingDataNotes = [
    hasBudgetInCurrency && budgetSummary.invalidEstimatedCount > 0
      ? (en ? `${budgetSummary.invalidEstimatedCount} budget item(s) lack a valid estimated amount.` : `ធាតុថវិកា ${budgetSummary.invalidEstimatedCount} មិនមានទឹកប្រាក់ប៉ាន់ស្មានត្រឹមត្រូវ។`)
      : null,
    hasBudgetInCurrency && budgetSummary.invalidActualCount > 0
      ? (en ? `${budgetSummary.invalidActualCount} budget item(s) lack a valid actual spent amount.` : `ធាតុថវិកា ${budgetSummary.invalidActualCount} មិនមានទឹកប្រាក់ចំណាយជាក់ស្ដែង។`)
      : null,
    hasGiftsInCurrency && giftSummary.invalidCount > 0
      ? (en ? `${giftSummary.invalidCount} gift record(s) have invalid amounts and are excluded.` : `ចំណងដៃ ${giftSummary.invalidCount} មានទឹកប្រាក់មិនត្រឹមត្រូវ និងត្រូវបានដកចេញ។`)
      : null,
    hasBudgetInCurrency && budgetSummary.unavailableCategoryCount > 0
      ? (en ? 'The category chart shows categories with complete amounts.' : 'ក្រាហ្វតាមប្រភេទបង្ហាញប្រភេទដែលមានទឹកប្រាក់ពេញលេញ។')
      : null,
  ].filter(Boolean);

  const actionLink = (
    <Link to={eventPath(eventId, hasBudgetInCurrency ? 'budget' : 'gifts')} className="workspace-text-link">
      {hasBudgetInCurrency ? (en ? 'Open budget' : 'បើកថវិកា') : (en ? 'Open gifts' : 'បើកចំណងដៃ')}
    </Link>
  );

  const viewToolbar = availableViews.length > 1 ? (
    <div className="overview-card-subbar">
      <div className="overview-segmented" role="group" aria-label={en ? `${currency} chart view` : `ទម្រង់ហិរញ្ញវត្ថុ ${currency}`}>
        <button type="button" aria-pressed={activeView === 'overview'} onClick={() => setSelectedView('overview')}>
          {en ? 'Summary' : 'សង្ខេប'}
        </button>
        {canShowCategories && (
          <button type="button" aria-pressed={activeView === 'categories'} onClick={() => setSelectedView('categories')}>
            {en ? 'Categories' : 'តាមប្រភេទ'}
          </button>
        )}
        {canShowUtilization && (
          <button type="button" aria-pressed={activeView === 'utilization'} onClick={() => setSelectedView('utilization')}>
            {en ? 'Budget %' : 'អត្រាថវិកា'}
          </button>
        )}
        {canShowGiftTimeline && (
          <button type="button" aria-pressed={activeView === 'gifts'} onClick={() => setSelectedView('gifts')}>
            {en ? 'Gifts trend' : 'ចំណងដៃតាមថ្ងៃ'}
          </button>
        )}
      </div>
    </div>
  ) : null;

  return (
    <section className="workspace-section overview-analytics-card" aria-label={en ? `${currency} financial summary` : `សង្ខេបហិរញ្ញវត្ថុ ${currency}`}>
      {activeView === 'categories' ? (
        <DataChart
          kind="stacked-bar"
          transitionKey={`${currency}-categories`}
          currency={currency}
          title={en ? `Financial comparison (${currency})` : `ប្រៀបធៀបហិរញ្ញវត្ថុ (${currency})`}
          description={en
            ? `Budget categories in ${currency} only (separate from ${otherCurrency} and ABA PayWay settlements).`
            : `ប្រភេទថវិកាជា ${currency} ប៉ុណ្ណោះ (ដាច់ដោយឡែកពី ${otherCurrency} និងការទូទាត់ ABA PayWay)។`}
          categories={categoryNames}
          series={categorySeries}
          actions={actionLink}
          toolbar={viewToolbar}
        />
      ) : activeView === 'utilization' ? (
        <DataChart
          kind="gauge"
          transitionKey={`${currency}-utilization`}
          currency={currency}
          title={en ? `Financial comparison (${currency})` : `ប្រៀបធៀបហិរញ្ញវត្ថុ (${currency})`}
          description={en
            ? `Actual spent vs estimated ${currency} budget (separate from ${otherCurrency} and ABA PayWay settlements).`
            : `ចំណាយជាក់ស្ដែងធៀបនឹងថវិកាប៉ាន់ស្មាន ${currency} (ដាច់ដោយឡែកពី ${otherCurrency})។`}
          gauge={{
            value: expense,
            total: estimated,
            label: en ? `${currency} budget used` : `ការប្រើប្រាស់ថវិកា ${currency}`,
            numeratorLabel: en ? 'Actual spent' : 'ចំណាយជាក់ស្ដែង',
            denominatorLabel: en ? 'Estimated budget' : 'ថវិកាប៉ាន់ស្មាន',
            subtitle: `${chartValue(expense, currency, lang)} / ${chartValue(estimated, currency, lang)}`,
            tone: expense > estimated ? 'danger' : 'gold',
            overLimitTone: 'danger',
          }}
          actions={actionLink}
          toolbar={viewToolbar}
        />
      ) : activeView === 'gifts' ? (
        <DataChart
          kind="line"
          transitionKey={`${currency}-gifts`}
          currency={currency}
          title={en ? `Financial comparison (${currency})` : `ប្រៀបធៀបហិរញ្ញវត្ថុ (${currency})`}
          description={en
            ? `Owner-recorded ${currency} gifts by date (distinct from ABA PayWay settlements).`
            : `ចំណងដៃកត់ត្រាដោយម្ចាស់ជា ${currency} តាមកាលបរិច្ឆេទ (មិនមែនជាការទូទាត់ ABA PayWay)។`}
          rows={giftSummary.timelineRows}
          summary={giftSummary.undatedCount > 0
            ? (en ? `${giftSummary.undatedCount} undated gift record(s) excluded from timeline.` : `កំណត់ត្រាចំណងដៃគ្មានថ្ងៃទី ${giftSummary.undatedCount} មិនរាប់ក្នុងក្រាហ្វពេលវេលា។`)
            : undefined}
          actions={actionLink}
          toolbar={viewToolbar}
        />
      ) : (
        <DataChart
          kind="bar"
          transitionKey={`${currency}-overview`}
          currency={currency}
          title={en ? `Financial comparison (${currency})` : `ប្រៀបធៀបហិរញ្ញវត្ថុ (${currency})`}
          description={en
            ? `Recorded ${currency} budget and owner-recorded gifts kept separate from ${otherCurrency} and ABA PayWay settlements.`
            : `ទិន្នន័យថវិកា និងចំណងដៃកត់ត្រាជា ${currency} បង្ហាញដាច់ដោយឡែកពី ${otherCurrency} និងការទូទាត់ ABA PayWay។`}
          rows={overviewRows}
          actions={actionLink}
          toolbar={viewToolbar}
        />
      )}

      {missingDataNotes.length > 0 && (
        <p className="kp-chart-note" role="status">{missingDataNotes.join(' ')}</p>
      )}
    </section>
  );
}

export default function DashboardAnalytics({
  stats,
  dashboard,
  budgetItems = [],
  gifts = [],
  en,
  eventId,
}) {
  const funnelRows = [
    isFiniteNonNegativeInt(stats.guestTotal)
      ? { key: 'records', label: en ? 'Guest list' : 'បញ្ជីភ្ញៀវ', value: stats.guestTotal, tone: 'muted' }
      : null,
    isFiniteNonNegativeInt(stats.totalInvited)
      ? { key: 'invited', label: en ? 'Invited' : 'បានអញ្ជើញ', value: stats.totalInvited, tone: 'info' }
      : null,
    isFiniteNonNegativeInt(dashboard?.deliverySent)
      ? { key: 'delivered', label: en ? 'Sent' : 'បានផ្ញើ', value: dashboard.deliverySent, tone: 'gold' }
      : null,
    isFiniteNonNegativeInt(stats.rsvpYes)
      ? { key: 'attending', label: en ? 'Confirmed' : 'បញ្ជាក់ចូលរួម', value: stats.rsvpYes, tone: 'success' }
      : null,
    isFiniteNonNegativeInt(stats.checkedInCount)
      ? { key: 'checkedIn', label: en ? 'Checked in' : 'បានចូលរួម', value: stats.checkedInCount, tone: 'action' }
      : null,
  ].filter(Boolean);

  const hasFunnel = funnelRows.some((row) => row.value > 0);

  return (
    <div className="overview-analytics-row">
      {hasFunnel && (
        <section className="workspace-section overview-analytics-card overview-analytics-card--funnel" aria-label={en ? 'Invitation reach and attendance' : 'ដំណើរការភ្ញៀវ និងវត្តមាន'}>
          <DataChart
            kind="bar"
            title={en ? 'Invitation reach & attendance' : 'វឌ្ឍនភាពភ្ញៀវ និងការចូលរួម'}
            description={en ? 'Counts from guest, delivery, RSVP and check-in records.' : 'ចំនួនកំណត់ត្រាភ្ញៀវ ការផ្ញើ RSVP និងវត្តមាន។'}
            rows={funnelRows}
            methodNote={en
              ? 'Counts persisted guest rows, guests with invite tokens/send status, SENT deliveries, ATTENDING RSVPs, and active check-ins.'
              : 'រាប់កំណត់ត្រាភ្ញៀវ អ្នកបានផ្ញើសំបុត្រ RSVP ចូលរួម និងវត្តមានសកម្មលើម៉ាស៊ីនមេ។'}
            actions={
              <Link to={eventPath(eventId, 'reports')} className="workspace-text-link">
                {en ? 'Full reports' : 'របាយការណ៍ពេញ'}
              </Link>
            }
          />
        </section>
      )}
      <CurrencyFinancialChart
        currency="USD"
        budgetItems={budgetItems}
        gifts={gifts}
        estimated={stats.estimatedAmounts?.USD}
        expense={stats.expenseAmounts?.USD}
        giftTotal={stats.giftAmounts?.USD}
        en={en}
        eventId={eventId}
      />
      <CurrencyFinancialChart
        currency="KHR"
        budgetItems={budgetItems}
        gifts={gifts}
        estimated={stats.estimatedAmounts?.KHR}
        expense={stats.expenseAmounts?.KHR}
        giftTotal={stats.giftAmounts?.KHR}
        en={en}
        eventId={eventId}
      />
    </div>
  );
}
