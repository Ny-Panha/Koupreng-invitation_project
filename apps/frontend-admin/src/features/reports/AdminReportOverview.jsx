import { AdminSkeleton } from '../../shared/ui/AdminSkeleton';
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookmarkPlus, Printer, RefreshCw, CircleAlert, X } from "lucide-react";
import { ActionButton, AdminModal, AdminPageHeader } from "../../shared/ui";
import adminService from "../../shared/api/adminService";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { readAuth } from "../../shared/utils";
import {
  reportLabel,
  reportPreset,
} from "./reportModel";
import ReportOverviewCards from "./components/ReportOverviewCards";
import InvitationsReportSection from "./components/InvitationsReportSection";
import FinancialReportSection from "./components/FinancialReportSection";
import SubscriptionsReportSection from "./components/SubscriptionsReportSection";
import GuestsRsvpCheckinSection from "./components/GuestsRsvpCheckinSection";
import SystemHealthSection from "./components/SystemHealthSection";
import ReportPrintPreviewModal from "./components/ReportPrintPreviewModal";
import ReportLedger from "./components/ReportLedger";
import ReportFilters from "./components/ReportFilters";
import ReportAnalytics from "./components/ReportAnalytics";
import ReportNavigation from "./components/ReportNavigation";
import ReportExportMenu from "./components/ReportExportMenu";
import {
  periodLabel,
  workspaceText,
} from "./reportWorkspace";
import "./reports.css";

export default function AdminReportOverview() {
  const { lang } = useAdminLanguage(),
    text = (key) => workspaceText(key, lang);
  const [urlParams, setParams] = useSearchParams();
  const params = useMemo(() => {
    const next = new URLSearchParams(urlParams);
    if (!next.has("from") && !next.has("to")) {
      const requested = next.get("preset");
      const preset = ["today", "last7", "last30", "last90", "thisMonth", "thisYear"].includes(requested)
        ? requested : "last30";
      const defaults = reportPreset(preset);
      next.set("from", defaults.from);
      next.set("to", defaults.to);
      next.set("preset", preset);
    } else if (!next.has("preset")) next.set("preset", "custom");
    if (!next.has("report")) next.set("report", "executive");
    return next;
  }, [urlParams]);
  const [definitions, setDefinitions] = useState(null),
    [definitionError, setDefinitionError] = useState("");
  const [snapshot, setSnapshot] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  const [exporting, setExporting] = useState(""),
    [feedback, setFeedback] = useState(""),
    [exportFailed, setExportFailed] = useState(false),
    [preview, setPreview] = useState(null);
  const [viewDraft, setViewDraft] = useState(null);
  const reportOwner = readAuth()?.user?.id;
  const savedViewsKey = reportOwner == null ? null : `koupreng.admin.report.savedViews.${reportOwner}`;
  const [savedViews, setSavedViews] = useState(() => {
    try {
      const raw = savedViewsKey ? localStorage.getItem(savedViewsKey) : null;
      const stored = raw ? JSON.parse(raw) : [];
      return Array.isArray(stored) ? stored : [];
    } catch {
      return [];
    }
  });
  const code = params.get("report");
  const definition = useMemo(
    () => definitions?.find((item) => item.code === code),
    [definitions, code],
  );
  useEffect(() => {
    if (params.toString() !== urlParams.toString())
      setParams(params, { replace: true });
  }, [params, urlParams, setParams]);
  useEffect(() => {
    let active = true;
    adminService
      .reportDefinitions()
      .then((data) => {
        if (active) {
          if (!Array.isArray(data?.definitions))
            throw new Error("Report definitions unavailable");
          setDefinitions(data.definitions);
          setDefinitionError("");
        }
      })
      .catch((failure) => {
        if (active)
          setDefinitionError(
            failure.status === 403
              ? "FORBIDDEN"
              : failure.message || "Report definitions unavailable",
          );
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  const request = useMemo(() => {
    if (!definition) return null;
    const result = {
      from: params.get("from"),
      to: params.get("to"),
      dateDimension:
        params.get("dateDimension") || definition.defaultDateDimension,
      page: Number(params.get("page") || 0),
      size: Number(params.get("size") || 20),
    };
    for (const key of [...definition.filters, "sort", "direction"])
      if (params.get(key)) result[key] = params.get(key);
    return result;
  }, [definition, params]);
  const requestKey = JSON.stringify([code, request]);
  useEffect(() => {
    if (!request) return;
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const operation =
      code === "invitations"
        ? adminService.invitationsReport(
            { ...request, view: "ledger" },
            controller.signal,
          )
        : adminService.managementReport(code, request, controller.signal);
    operation
      .then((data) => {
        if (active) {
          if (
            !data?.definition ||
            !data?.metadata?.snapshotId ||
            !Array.isArray(data.rows)
          )
            throw new Error("Incomplete report response");
          setSnapshot({ key: requestKey, data });
        }
      })
      .catch((failure) => {
        if (active)
          setError(
            failure.status === 403
              ? "FORBIDDEN"
              : failure.message || "Report unavailable",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [requestKey, refresh, request, code]); // requestKey captures the immutable serialized request; stale responses are discarded.
  const report =
    snapshot?.key === requestKey && error !== "FORBIDDEN"
      ? snapshot.data
      : null;
  const openSaveView = () => {
    if (!definition) return;
    setViewDraft({
      label: `${reportLabel(definition, lang)} · ${periodLabel(params.get("from"), params.get("to"), lang)}`,
      search: params.toString(),
    });
  };
  const saveCurrentView = (event) => {
    event.preventDefault();
    const label = viewDraft?.label.trim();
    if (!label) return;
    const entry = { id: String(Date.now()), label, search: viewDraft.search };
    const next = [entry, ...savedViews.filter((v) => v.search !== entry.search)].slice(0, 6);
    setSavedViews(next);
    setViewDraft(null);
    try {
      if (savedViewsKey) localStorage.setItem(savedViewsKey, JSON.stringify(next));
    } catch {
      /* Session-only view persistence remains functional. */
    }
  };
  const removeSavedView = (id) => {
    const next = savedViews.filter((v) => v.id !== id);
    setSavedViews(next);
    try {
      if (savedViewsKey) localStorage.setItem(savedViewsKey, JSON.stringify(next));
    } catch {
      /* Ignore storage failure. */
    }
  };
  const updateQuery = (patch) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch))
      if (value == null || value === "" || value === "ALL") next.delete(key);
      else next.set(key, String(value));
    setParams(next);
  };
  const chooseReport = (nextCode, extra = {}) => {
    if (nextCode === code && Object.keys(extra).length === 0) return;
    setParams({
      report: nextCode,
      from: params.get("from"),
      to: params.get("to"),
      preset: params.get("preset") || "custom",
      ...extra,
    });
  };
  const reset = () =>
    setParams({
      report: code,
      from: params.get("from"),
      to: params.get("to"),
      preset: params.get("preset") || "custom",
    });
  const disabled = loading || Boolean(error) || !report || Boolean(exporting);
  const download = async (format, wholeWorkbook = false) => {
    const captured = {
      code: wholeWorkbook ? "all" : code,
      parameters: wholeWorkbook
        ? { from: request.from, to: request.to }
        : { ...request },
      definition,
    };
    setExporting(
      `${captured.code} \u00b7 ${captured.parameters.from} / ${captured.parameters.to}`,
    );
    setFeedback("");
    setExportFailed(false);
    try {
      const result = await adminService.exportManagementReport(
        captured.code,
        format,
        captured.parameters,
      );
      const blob = result instanceof Blob ? result : result?.data;
      if (!(blob instanceof Blob) || blob.size === 0)
        throw new Error(text("exportError"));
      if (format === "html")
        setPreview({
          blob,
          title: reportLabel(captured.definition, lang),
          wide: captured.definition.columns.length > 6,
          from: captured.parameters.from,
          to: captured.parameters.to,
        });
      else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `koupreng-${captured.code}-${captured.parameters.from}-${captured.parameters.to}${format === "csv-page" ? "-page" : ""}.${format === "csv-page" ? "csv" : format}`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setFeedback(text("exported"));
      }
    } catch (failure) {
      let message =
        failure.status === 403 ? text("permission") : text("exportError");
      if (failure.data instanceof Blob) {
        try {
          const details = JSON.parse(await failure.data.text());
          if (details.message) message = details.message;
        } catch {
          /* A non-JSON proxy response has no safe message contract. */
        }
      } else if (failure.message) message = failure.message;
      setFeedback(message);
      setExportFailed(true);
    } finally {
      setExporting("");
    }
  };
  let ledger;
  if (report) {
    const props = {
      report,
      lang,
      onQuery: updateQuery,
      disabled: loading,
      onReset: reset,
      children: (
        <ReportAnalytics
          report={report}
          lang={lang}
          onCategory={(category) =>
            chooseReport("invitations", { eventType: category })
          }
        />
      ),
    };
    ledger = ["payments", "reconciliation"].includes(code) ? (
      <FinancialReportSection key={code} {...props} />
    ) : code === "invitations" ? (
      <InvitationsReportSection key={code} {...props} />
    ) : code === "engagement" ? (
      <GuestsRsvpCheckinSection {...props} />
    ) : code === "system" ? (
      <SystemHealthSection {...props} />
    ) : code === "subscriptions" ? (
      <SubscriptionsReportSection {...props} />
    ) : (
      <>
        {props.children}
        <ReportLedger key={code} {...props} />
      </>
    );
  }
  return (
    <section
      className="management-reports"
      lang={lang}
      data-report={code}
      aria-busy={Boolean(definition) && loading}
    >
      <AdminPageHeader
        className="kr-masthead-header"
        title={text("title")}
        meta={
          <span className="kr-masthead-meta">
            <span>{periodLabel(params.get("from"), params.get("to"), lang)}</span>
            {report?.totalElements != null && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {report.totalElements.toLocaleString("en-US")} {text("records")}
                </span>
              </>
            )}
            {report?.metadata?.snapshotId && (
              <>
                <span aria-hidden="true">·</span>
                <code className="font-mono text-[11px]">{report.metadata.snapshotId}</code>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{text("periodHint")}</span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {definition && (
              <ActionButton
                type="button"
                variant="ghost"
                disabled={disabled}
                onClick={() => download("html")}
              >
                <Printer size={15} aria-hidden="true" />
                {text("printPreview")}
              </ActionButton>
            )}
            {definition && (
              <ReportExportMenu
                reportName={reportLabel(definition, lang)}
                rowCount={report?.totalElements}
                filters={request}
                columns={definition.columns}
                disabled={disabled}
                onDownload={download}
                onPageCsv={() => download("csv-page")}
                lang={lang}
              />
            )}
            {definition && (
              <ActionButton
                type="button"
                onClick={openSaveView}
                title={text("saveView")}
                aria-label={text("saveView")}
              >
                <BookmarkPlus size={15} aria-hidden="true" />
                <span className="hidden sm:inline">{text("saveView")}</span>
              </ActionButton>
            )}
            <ActionButton
              disabled={loading && Boolean(definitions)}
              onClick={() => setRefresh((value) => value + 1)}
              aria-label={text("refresh")}
              title={text("refresh")}
            >
              <RefreshCw
                size={15}
                aria-hidden="true"
                className={loading ? "report-spinning" : ""}
              />
              <span className="hidden sm:inline">{text("refresh")}</span>
            </ActionButton>
          </div>
        }
      />
      {definitionError && (
        <div role="alert">
          {definitionError === "FORBIDDEN"
            ? text("permission")
            : definitionError}
          <ActionButton onClick={() => setRefresh((value) => value + 1)}>
            {text("retry")}
          </ActionButton>
        </div>
      )}
      <div className="kr-workbench">
      {definitions && (
        <ReportNavigation
          definitions={definitions}
          code={code}
          onChoose={chooseReport}
          lang={lang}
        />
      )}
      <div className="kr-workbench-body">
      {definition && <h2 className="kr-report-title">{reportLabel(definition, lang)}</h2>}
      {savedViews.length > 0 && (
        <div className="report-saved-views" aria-label={lang === "en" ? "Saved report views" : "តម្រងដែលបានរក្សាទុក"}>
          {savedViews.map((view) => (
            <span key={view.id} className="report-saved-chip">
              <button
                type="button"
                onClick={() => setParams(new URLSearchParams(view.search))}
              >
                {view.label}
              </button>
              <button
                type="button"
                className="report-saved-remove"
                aria-label={`${lang === "en" ? "Remove saved view" : "លុប"} ${view.label}`}
                onClick={() => removeSavedView(view.id)}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
      {definition && (
        <ReportFilters
          key={code}
          definition={definition}
          params={params}
          onQuery={updateQuery}
          onReset={reset}
          lang={lang}
        />
      )}
      <p role={exportFailed ? "alert" : "status"} className="report-feedback">
        {exporting
          ? `${text("exporting")} ${exporting}`
          : feedback ||
            (loading && definition
              ? text(report ? "refreshing" : "loadingReport")
              : "")}
      </p>
      {error && (
        <div role="alert" className="report-alert">
          <CircleAlert size={20} aria-hidden="true" />
          {error === "FORBIDDEN" ? text("permission") : error}
          {report && <p>{text("stale")}</p>}
          <ActionButton onClick={() => setRefresh((value) => value + 1)}>
            {text("retry")}
          </ActionButton>
        </div>
      )}
      {!loading && definitions && definitions.length > 0 && !definition && (
        <div role="alert">
          {text("unavailable")}
          <ActionButton onClick={() => chooseReport("executive")}>
            {text("reset")}
          </ActionButton>
        </div>
      )}
      {loading && !report && !error && (
        <AdminSkeleton layout="reports" label={text("loadingReport")} />
      )}
      {report && (
        <>
          {code === "executive" && (
            <ReportOverviewCards summary={report.filteredSummary} lang={lang} />
          )}
          {ledger}
        </>
      )}
      </div>
      </div>
      {viewDraft && (
        <AdminModal open title={text("saveView")} icon={BookmarkPlus} onClose={() => setViewDraft(null)}
          footer={<>
            <ActionButton onClick={() => setViewDraft(null)}>{lang === "en" ? "Cancel" : "បោះបង់"}</ActionButton>
            <ActionButton variant="primary" type="submit" form="save-report-view" disabled={!viewDraft.label.trim()}>
              {lang === "en" ? "Save" : "រក្សាទុក"}
            </ActionButton>
          </>}>
          <form id="save-report-view" onSubmit={saveCurrentView}>
            <label className="kr-save-view-label">
              {lang === "en" ? "View name" : "ឈ្មោះទិដ្ឋភាព"}
              <input className="text-input" maxLength={100} value={viewDraft.label} required
                onChange={event => setViewDraft(previous => ({ ...previous, label: event.target.value }))}
              />
            </label>
          </form>
        </AdminModal>
      )}
      {preview && (
        <ReportPrintPreviewModal
          preview={preview}
          onClose={() => setPreview(null)}
          lang={lang}
        />
      )}
    </section>
  );
}
