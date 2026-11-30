import { buildReportCsv } from './model/reportCsv';
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, FileDown, Printer, RefreshCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { ErrorState, Modal } from "@/shared/ui";
import { buildFinancialReport, filterFinancialSource } from "./model/financialReport";
import { useActiveEventReport } from "./hooks/useActiveEventReport";
import OwnerReportSummary from "./components/OwnerReportSummary";
import ReportFinancialOverview from './components/ReportFinancialOverview';
import { useSearchParams } from 'react-router-dom';
import { cambodiaDay } from '@/shared/charts/chartFormat';
import "./ReportsPage.css";
import './ReportResponsive.css';

function readFilters(params) {
  const day=key => /^\d{4}-\d{2}-\d{2}$/.test(params.get(key) || '') ? cambodiaDay(params.get(key)) || '' : '';
  return {currency:['USD','KHR'].includes(params.get('currency')) ? params.get('currency') : '',from:day('from'),to:day('to')};
}

export default function FinancialReport() {
  const { text: t, lang } = useBackendMessages("reports");
  const { sourceData, generatedAt, loading, error, reload } = useActiveEventReport();
  const [searchParams,setSearchParams]=useSearchParams();
  const filters=useMemo(() => readFilters(searchParams),[searchParams]);
  const setFilters=update => setSearchParams(current => {
    const next=typeof update === 'function' ? update(readFilters(current)) : update;
    const params=new URLSearchParams(current);
    for(const key of ['currency','from','to']) {if(next[key]) params.set(key,next[key]);else params.delete(key);}
    return params;
  },{replace:true});
  const [kind, setKind] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(() => !window.matchMedia('(max-width: 700px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px)');
    const change = event => setFiltersOpen(!event.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const hasFilters = Boolean(filters.currency || filters.from || filters.to);
  const [refreshCount, setRefreshCount] = useState(0);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(100);
  const previewTrigger = useRef(null);
  const wasPreview = useRef(false);

  const { report, calculationError } = useMemo(() => {
    try {
      if(filters.from && filters.to && filters.from>filters.to) throw new Error(lang === 'en' ? 'The start date must be on or before the end date.' : 'កាលបរិច្ឆេទចាប់ផ្តើមត្រូវតែមុន ឬស្មើថ្ងៃបញ្ចប់។');
      return { report: sourceData ? buildFinancialReport(filterFinancialSource(sourceData, { ...filters, kind })) : null };
    }
    catch (error) { return { report: null, calculationError: error.message }; }
  }, [sourceData, filters, lang, kind]);

  const event = sourceData?.invitation;
  const eventPeople = [event?.groomName, event?.brideName].filter(Boolean).join(" & ")
    || [event?.hostName, event?.partnerName].filter(Boolean).join(" & ")
    || event?.ownerName
    || "";
  const eventTitle = event?.title || eventPeople || `កម្មវិធី #${event?.id || ""}`;
  const invitationId = event?.id || event?.invitationId;
  const hasServerInvitation = Number.isInteger(Number(invitationId)) && Number(invitationId) > 0;

  useEffect(() => {
    if (wasPreview.current && !isPreviewMode) previewTrigger.current?.focus();
    wasPreview.current = isPreviewMode;
  }, [isPreviewMode]);

  const exportCsv = () => {
    const blob = new Blob([buildReportCsv(report, { kind, currency: filters.currency })], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `koupreng-financial-report-${invitationId}.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleRefresh = () => {
    setRefreshCount((count) => count + 1);
    reload();
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePrintPdf = () => {
    const originalTitle = document.title;
    const safeTitle = (eventTitle || "Event")
      .replace(/[\s/\\?%*:|"'<>]/g, "_")
      .slice(0, 40);
    const dateStamp = new Date().toISOString().slice(0, 10);
    document.title = `Koupreng-Financial-Report-${safeTitle}-${dateStamp}`;
    try {
      window.print();
    } finally {
      setTimeout(() => {
        document.title = originalTitle;
      }, 1000);
    }
  };

  return (
    <ReportSurface preview={isPreviewMode} onClose={() => setIsPreviewMode(false)} label={t("preview")}>
      {isPreviewMode && (
        <aside className="report-preview-toolbar reports-screen-only" role="region" aria-label={t("previewControls")}>
          <div className="report-preview-toolbar-inner">
            <div className="report-preview-meta">
              <span className="report-preview-badge">{t("paper")}</span>
              <strong>{t("preview")}</strong>
              <span className="report-preview-hint text-xs text-gray-300 hidden md:inline">
                {t("previewHint")}
              </span>
            </div>
            <div className="report-preview-controls">
              <div className="report-zoom-controls">
                <button
                  type="button"
                  className="report-zoom-btn"
                  onClick={() => setPreviewZoom((z) => Math.max(70, z - 10))}
                  disabled={previewZoom <= 70}
                  title={t("zoomOut")}
                  aria-label={t("zoomOut")}
                >
                  <ZoomOut size={15} aria-hidden="true" />
                </button>
                <span className="report-zoom-level">{previewZoom}%</span>
                <button
                  type="button"
                  className="report-zoom-btn"
                  onClick={() => setPreviewZoom((z) => Math.min(140, z + 10))}
                  disabled={previewZoom >= 140}
                  title={t("zoomIn")}
                  aria-label={t("zoomIn")}
                >
                  <ZoomIn size={15} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="report-preview-action report-preview-pdf"
                onClick={handlePrintPdf}
              >
                <FileDown size={15} aria-hidden="true" />
                <span>{t("pdf")}</span>
              </button>
              <button
                type="button"
                className="report-preview-action report-preview-print"
                onClick={handlePrint}
              >
                <Printer size={15} aria-hidden="true" />
                <span>{t("print")}</span>
              </button>
              <button
                type="button"
                className="report-preview-close"
                onClick={() => setIsPreviewMode(false)}
                aria-label={t("exit")}
              >
                <X size={17} aria-hidden="true" />
                <span>{t("exit")}</span>
              </button>
            </div>
          </div>
        </aside>
      )}

      <div
        className={`reports-content-container ${isPreviewMode ? "report-sheet-simulation" : ""}`}
        style={isPreviewMode && previewZoom !== 100 ? { transform: `scale(${previewZoom / 100})`, transformOrigin: "top center" } : undefined}
      >
        <div className="report-document-identity"><img src="/logo.png" alt="Koupreng" width="48" height="48" /><div><strong>គូព្រេង · Koupreng</strong><span lang="km">របាយការណ៍ហិរញ្ញវត្ថុកម្មវិធី</span><span lang="en">Event financial statement</span></div></div>
        <header className="financial-report-header flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h1 className="font-bold text-gray-800">{t("title")}</h1>
            <p className="report-event-title">{eventTitle}</p>
            <div className="report-event-meta">
              {event?.eventType && <span><strong>{t("type")}</strong> {eventTypeLabel(event.eventType, lang)}</span>}
              {eventPeople && eventPeople !== eventTitle && <span><strong>{t("host")}</strong> {eventPeople}</span>}
              <span><strong>{t("date")}</strong> {formatDate(event?.eventDate, lang)}</span>
              <span><strong>{t("generated")}</strong> {formatDateTime(generatedAt, lang)}</span>
            </div>
          </div>
          <div className="report-header-actions reports-screen-only flex flex-wrap items-center gap-2">
            <button type="button" className="report-action-btn" disabled={loading || !report} onClick={exportCsv}><FileDown size={16} aria-hidden="true" />CSV</button>
            <button
              type="button"
              className="report-action-btn"
              onClick={handleRefresh}
              disabled={loading}
              title={lang === "en" ? "Refresh report data" : "ផ្ទុកទិន្នន័យរបាយការណ៍ឡើងវិញ"}
            >
              <RefreshCw aria-hidden="true" size={16} />
              {lang === "en" ? "Refresh" : "ផ្ទុកឡើងវិញ"}
            </button>
            <button
              type="button"
              className="report-action-btn report-preview-btn"
              ref={previewTrigger}
              onClick={() => setIsPreviewMode(true)}
              disabled={loading || !report}
              title={t("preview")}
            >
              <Eye aria-hidden="true" size={16} />
              {t("preview")}
            </button>
            <button
              type="button"
              className="report-action-btn report-pdf-btn"
              onClick={handlePrintPdf}
              disabled={loading || !report}
              title={t("pdf")}
            >
              <FileDown aria-hidden="true" size={16} />
              {t("pdf")}
            </button>
            <button
              type="button"
              className="report-action-btn report-print-button"
              onClick={handlePrint}
              disabled={loading || !report}
              title={t("print")}
            >
              <Printer aria-hidden="true" size={16} />
              {t("print")}
            </button>
          </div>
        </header>

      {loading && sourceData && <LoadingRegion />}
      {calculationError && <ErrorState message={calculationError} />}
      {error && sourceData && <ErrorState message={error} onRetry={reload} />}
      {error && !sourceData ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !sourceData ? (
        <div className="report-loading reports-screen-only">
          <PageSkeleton layout="dashboard" />
        </div>
      ) : !report ? (
        <p className="report-no-event">{t("noEvent")}</p>
      ) : (
        <>
          <details className="report-filter-panel reports-screen-only" open={filtersOpen} onToggle={event => setFiltersOpen(event.currentTarget.open)}><summary>{lang === 'en' ? 'Filters & reporting period' : 'តម្រង និងរយៈពេលរបាយការណ៍'}{hasFilters && <span>{lang === 'en' ? 'Filtered' : 'បានត្រង'}</span>}</summary><section className="report-filters" aria-label={lang === 'en' ? 'Report filters' : 'តម្រងរបាយការណ៍'}>
            <label>{lang === 'en' ? 'Report' : 'របាយការណ៍'}<select value={kind} onChange={e => setKind(e.target.value)}><option value="all">{lang === 'en' ? 'Income & expenses' : 'ចំណូល និងចំណាយ'}</option><option value="income">{lang === 'en' ? 'Gift contributions' : 'ចំណងដៃ'}</option><option value="expenses">{lang === 'en' ? 'Expenses & budget' : 'ចំណាយ និងថវិកា'}</option></select></label>
            <label>{lang === 'en' ? 'Currency' : 'រូបិយប័ណ្ណ'}<select value={filters.currency} onChange={e => setFilters(current => ({ ...current, currency: e.target.value }))}><option value="">USD & KHR</option><option value="USD">USD</option><option value="KHR">KHR</option></select></label>
            <label>{lang === 'en' ? 'From' : 'ចាប់ពី'}<input type="date" value={filters.from} max={filters.to || undefined} onChange={e => setFilters(current => ({ ...current, from: e.target.value }))} /></label>
            <label>{lang === 'en' ? 'To' : 'រហូតដល់'}<input type="date" value={filters.to} min={filters.from || undefined} onChange={e => setFilters(current => ({ ...current, to: e.target.value }))} /></label>
            {hasFilters && <button type="button" className="report-action-btn" onClick={() => setFilters({ currency: '', from: '', to: '' })}>{lang === 'en' ? 'Reset filters' : 'សម្អាតតម្រង'}</button>}
          </section></details>
          {(filters.from || filters.to) && <p className="report-filter-scope">{lang === 'en' ? 'Undated entries are excluded. Attendance counts cover the whole event.' : 'មិនរាប់បញ្ចូលកំណត់ត្រាដែលគ្មានកាលបរិច្ឆេទ។ វត្តមានសម្រាប់កម្មវិធីទាំងមូល។'}</p>}
          {!!report.invalidRecords && <p role="alert" className="report-data-note">{lang === 'en' ? `${report.invalidRecords} record(s) have invalid amounts or unsupported currencies and are excluded from totals. Correct those records before using this report.` : `កំណត់ត្រាចំនួន ${report.invalidRecords} មានទឹកប្រាក់ ឬរូបិយប័ណ្ណមិនត្រឹមត្រូវ ហើយមិនត្រូវបានរាប់បញ្ចូលទេ។`}</p>}
          {!!report.pendingContributions && <p className="report-data-note">{lang === 'en' ? `${report.pendingContributions} pending contribution(s) excluded from received income.` : `ចំណងដៃមិនទាន់ទទួលចំនួន ${report.pendingContributions} មិនត្រូវបានរាប់ជាចំណូលទេ។`}</p>}
          <dl className="report-scope-meta"><div><dt>{lang === 'en' ? 'Reporting period' : 'រយៈពេលរបាយការណ៍'}</dt><dd>{filters.from || (lang === 'en' ? 'All recorded dates' : 'កាលបរិច្ឆេទទាំងអស់')} — {filters.to || (lang === 'en' ? 'Latest recorded date' : 'កាលបរិច្ឆេទចុងក្រោយ')}</dd></div><div><dt>{t('currency')}</dt><dd>{filters.currency || 'USD / KHR'}</dd></div><div><dt>{lang === 'en' ? 'Report scope' : 'វិសាលភាពរបាយការណ៍'}</dt><dd>{kind === 'income' ? (lang === 'en' ? 'Recognized income' : 'ចំណូលទទួលស្គាល់') : kind === 'expenses' ? (lang === 'en' ? 'Expense payments' : 'ការទូទាត់ចំណាយ') : (lang === 'en' ? 'Income & expense payments' : 'ចំណូល និងការទូទាត់ចំណាយ')}</dd></div></dl>
          <ReportFinancialOverview report={report} t={t} formatAmount={formatAmount} lang={lang} currency={filters.currency} />
          {report.aggregateMismatch && <p role="alert" className="report-data-note">{lang === 'en' ? 'Server aggregates differ from the loaded expense rows. This report, print and CSV use the loaded ledger consistently. Refresh and reconcile the source before approval.' : 'សរុបពីម៉ាស៊ីនមេខុសពីបញ្ជីចំណាយដែលបានផ្ទុក។ របាយការណ៍ ការបោះពុម្ព និង CSV ប្រើបញ្ជីដូចគ្នា។ ផ្ទុកឡើងវិញ និងផ្ទៀងផ្ទាត់មុនអនុម័ត។'}</p>}
          <section className="report-section report-accounting-basis">
            <h2>{lang === 'en' ? 'Payment basis & outstanding obligations' : 'មូលដ្ឋានការទូទាត់ និងកាតព្វកិច្ចនៅសល់'}</h2>
            <p>{lang === 'en' ? 'Recorded expenses are recorded payments. Budget remaining is a planning amount, not an unpaid invoice. Invoiced totals, payable balances and accrual profit/loss are not recorded here.' : 'ចំណាយកត់ត្រា គឺការទូទាត់ដែលបានកត់ត្រា។ ថវិកានៅសល់គឺទឹកប្រាក់គ្រោង មិនមែនវិក្កយបត្រមិនទាន់បង់ទេ។ ចំណាយតាមវិក្កយបត្រ បំណុលត្រូវបង់ និងប្រាក់ចំណេញ/ខាតតាមបង្គរ មិនត្រូវបានកត់ត្រានៅទីនេះទេ។'}</p>
            <div className="report-table-wrapper"><table className="report-table"><thead><tr><th>{t('currency')}</th><th>{lang === 'en' ? 'Paid expenses' : 'ចំណាយបានបង់'}</th><th>{lang === 'en' ? 'Cash-basis profit (surplus)' : 'ប្រាក់ចំណេញតាមសាច់ប្រាក់'}</th><th>{lang === 'en' ? 'Cash-basis loss (deficit)' : 'ការខាតតាមសាច់ប្រាក់'}</th><th>{lang === 'en' ? 'Outstanding payable' : 'បំណុលត្រូវបង់'}</th></tr></thead><tbody>{(filters.currency ? [filters.currency] : ['USD','KHR']).map(code => <tr key={code}><th scope="row">{code}</th><td>{formatAmount(report.paidExpenses[code], code)}</td><td>{formatAmount(report.profit[code], code)}</td><td>{formatAmount(report.loss[code], code)}</td><td>{lang === 'en' ? 'Unavailable' : 'មិនមានទិន្នន័យ'}</td></tr>)}</tbody></table></div>
          </section>
          <section className="report-summary-grid report-attendance-strip" aria-label={lang === 'en' ? 'Attendance summary' : 'សង្ខេបវត្តមានភ្ញៀវ'}>
            <StatCard label={t("invited")} value={report.guestStats.invited} />
            <StatCard label={t("attendees")} value={report.guestStats.attending} />
            <StatCard label={t("checkins")} value={report.guestStats.checkedIn} />
            <StatCard label={t("gifts")} value={report.guestStats.gifted} />
          </section>
          {hasServerInvitation && !hasFilters && kind === 'all' && <OwnerReportSummary invitationId={invitationId} refreshKey={refreshCount} />}

          <section className="report-channel-grid" aria-label={t("channels")}>
            <MoneyCard label="ABA / KHQR" amounts={report.digitalIncome} tone="income" detail={t("digitalDetail")} />
            <MoneyCard label={t("cash")} amounts={report.cashIncome} tone="expense" detail={t("cashDetail")} />
            <MoneyCard label={lang === 'en' ? 'Other recorded income' : 'ចំណូលកត់ត្រាផ្សេងទៀត'} amounts={report.otherIncome} tone="income" />
          </section>

          {kind !== "expenses" && <section className="report-section">
            <div className="report-section-heading">
              <div>
                <h2>{t("incomeTable")}</h2>
              </div>
              <strong>{report.incomeRows.length} {t("records")}</strong>
            </div>
            <div className="report-table-wrapper" tabIndex={0} role="region" aria-label={t("incomeTable")}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>{t("name")}</th>
                    <th>{t("group")}</th>
                    <th className="is-numeric">{t("amount")}</th>
                    <th>{t("currency")}</th>
                    <th>{t("method")}</th>
                    <th>{t("note")}</th>
                    <th>{lang === 'en' ? 'Record date' : 'ថ្ងៃកត់ត្រា'}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.incomeRows.length ? report.incomeRows.map((row) => (
                    <tr key={row.id}>
                      <td data-label={t("name")}>{row.name || "—"}</td>
                      <td data-label={t("group")}>{row.side}</td>
                      <td data-label={t("amount")} className="is-numeric">{formatAmount(row.amount, row.currency)}</td>
                      <td data-label={t("currency")}>{row.currency}</td>
                      <td data-label={t("method")}>{row.method}</td>
                      <td data-label={t("note")}>{row.note || "—"}</td>
                      <td data-label={lang === 'en' ? 'Record date' : 'ថ្ងៃកត់ត្រា'}>{formatDate(row.date, lang)}</td>
                    </tr>
                  )) : <EmptyTableRow columns={7} t={t} />}
                </tbody>
                <tfoot>{(filters.currency ? [filters.currency] : ['USD','KHR']).map(code => <tr key={code}><th scope="row" colSpan={2}>{lang === 'en' ? 'Total income' : 'ចំណូលសរុប'} ({code})</th><td className="is-numeric">{formatAmount(report.totalIncome[code],code)}</td><td>{code}</td><td colSpan={3} /></tr>)}</tfoot>
              </table>
            </div>
          </section>}

          {kind !== "income" && <section className="report-section">
            <div className="report-section-heading">
              <div>
                <h2>{t("expenseTable")}</h2>
              </div>
              <strong>{report.expenseRows.length} {t("records")}</strong>
            </div>
            <div className="report-table-wrapper" tabIndex={0} role="region" aria-label={t("expenseTable")}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>{t("category")}</th>
                    <th>{lang === 'en' ? 'Expense item' : 'ធាតុចំណាយ'}</th>
                    <th>{t("vendor")}</th>
                    <th className="is-numeric">{t("planned")}</th>
                    <th className="is-numeric">{t("actual")}</th>
                    <th>{t("currency")}</th>
                    <th>{lang === 'en' ? 'Record date' : 'ថ្ងៃកត់ត្រា'}</th>
                    <th>{t('note')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.expenseRows.length ? report.expenseRows.map((row) => (
                    <tr key={row.id}>
                      <td data-label={t("category")}>{row.category}</td>
                      <td data-label={lang === 'en' ? 'Expense item' : 'ធាតុចំណាយ'}>{row.name || '—'}</td>
                      <td data-label={t("vendor")}>{row.vendor || "—"}</td>
                      <td data-label={t("planned")} className="is-numeric">{formatAmount(row.budget, row.currency)}</td>
                      <td data-label={t("actual")} className="is-numeric">{row.hasActual ? formatAmount(row.amount, row.currency) : "—"}</td>
                      <td data-label={t("currency")}>{row.currency}</td>
                      <td data-label={lang === 'en' ? 'Record date' : 'ថ្ងៃកត់ត្រា'}>{formatDate(row.date, lang)}</td>
                      <td data-label={t('note')}>{row.note || '—'}</td>
                    </tr>
                  )) : <EmptyTableRow columns={8} t={t} />}
                </tbody>
              </table>
            </div>
          </section>}

          {kind !== 'income' && <section className="report-section" aria-label={lang === 'en' ? 'Expense category subtotals' : 'សរុបរងតាមប្រភេទចំណាយ'}>
            <div className="report-section-heading"><h2>{lang === 'en' ? 'Expense category subtotals' : 'សរុបរងតាមប្រភេទចំណាយ'}</h2></div>
            <div className="report-table-wrapper"><table className="report-table"><thead><tr><th>{t('category')}</th><th>{t('currency')}</th><th className="is-numeric">{t('planned')}</th><th className="is-numeric">{t('actual')}</th></tr></thead><tbody>{report.categoryTotals.map(row => <tr key={`${row.category}:${row.currency}`}><td data-label={t('category')}>{row.category}</td><td data-label={t('currency')}>{row.currency}</td><td data-label={t('planned')} className="is-numeric">{formatAmount(row.budget[row.currency],row.currency)}</td><td data-label={t('actual')} className="is-numeric">{formatAmount(row.amount[row.currency],row.currency)}</td></tr>)}</tbody><tfoot>{(filters.currency ? [filters.currency] : ['USD','KHR']).map(code => <tr key={code}><th scope="row">{lang === 'en' ? 'Grand total' : 'សរុបរួម'}</th><td>{code}</td><td className="is-numeric">{formatAmount(report.plannedBudget[code],code)}</td><td className="is-numeric">{formatAmount(report.totalExpenses[code],code)}</td></tr>)}</tfoot></table></div>
          </section>}

          <p className="report-data-note">
            {t("dataNote")}
          </p>

          <footer className="report-signatures">
            <SignatureBlock title={lang === 'en' ? 'Prepared by' : 'រៀបចំដោយ'} subtitle={t("organizerSignature")} />
            <SignatureBlock title={lang === 'en' ? 'Reviewed by' : 'ពិនិត្យដោយ'} subtitle={t("ownerSignature")} />
          </footer>
          <div className="report-page-number" aria-hidden="true" />
        </>
      )}
      </div>
    </ReportSurface>
  );
}

function ReportSurface({ preview, onClose, label, children }) {
  return preview
    ? <Modal isOpen onClose={onClose} ariaLabel={label} showHeader={false} size="full" className="workspace-dialog reports-page financial-report-page is-print-preview" backdropClassName="report-preview-backdrop">{children}</Modal>
    : <main className="dash-main reports-page financial-report-page">{children}</main>;
}

function MoneyCard({ label, amounts, tone, detail }) {
  return (
    <article className={`report-summary-card money-card is-${tone} shadow-sm hover:shadow-md transition-all rounded-2xl p-5`}>
      <span className="report-card-label">{label}</span>
      <div className="money-card-amounts">
        <strong className={`report-amount report-amount--${tone}`}>{formatAmount(amounts.USD, "USD")}</strong>
        <strong className={`report-amount report-amount--${tone}`}>{formatAmount(amounts.KHR, "KHR")}</strong>
      </div>
      <small className="report-card-detail">{detail}</small>
    </article>
  );
}

function StatCard({ label, value }) {
  return (
    <article className="report-summary-card stat-card shadow-sm hover:shadow-md transition-all rounded-2xl p-5">
      <span className="report-card-label">{label}</span>
      <strong>{new Intl.NumberFormat("en-US").format(value)}</strong>
    </article>
  );
}

function EmptyTableRow({ columns, t }) {
  return <tr><td className="report-table-empty" colSpan={columns}>{t("empty")}</td></tr>;
}

function SignatureBlock({ title, subtitle }) {
  return (
    <div className="report-signature-block">
      <div className="report-signature-line" />
      <strong>{title}</strong>
      <span>{subtitle}</span>
    </div>
  );
}

function formatAmount(value, currency) {
  const number = Number(value) || 0;
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: currency === "KHR" ? 0 : 2,
  }).format(number);
  return currency === "KHR" ? `${formatted} ៛` : `$${formatted}`;
}

function formatDate(value, lang) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "km-KH", { dateStyle: "medium" }).format(date);
}

function formatDateTime(value, lang) {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "km-KH", { dateStyle: "medium", timeStyle: "short", timeZone: 'Asia/Phnom_Penh' }).format(value);
}

function eventTypeLabel(type, lang) {
  const labels = {
    WEDDING: "អាពាហ៍ពិពាហ៍",
    ENGAGEMENT: "ពិធីភ្ជាប់ពាក្យ",
    BIRTHDAY: "ខួបកំណើត",
    ANNIVERSARY: "ខួបអនុស្សាវរីយ៍",
    CORPORATE: "កម្មវិធីស្ថាប័ន",
    OTHER: "កម្មវិធីផ្សេងៗ",
  };
  const en = { WEDDING: "Wedding", ENGAGEMENT: "Engagement", BIRTHDAY: "Birthday", ANNIVERSARY: "Anniversary", CORPORATE: "Corporate event", OTHER: "Other event" };
  return (lang === "en" ? en[type] : labels[type]) || String(type || "—");
}
