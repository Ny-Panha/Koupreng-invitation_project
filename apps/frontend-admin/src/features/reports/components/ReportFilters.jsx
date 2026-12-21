import { useId, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ActionButton } from "../../../shared/ui/AdminUI";
import { addDays, reportPreset } from "../reportModel";
import { valueLabel, workspaceText } from "../reportWorkspace";
import ReportDrawer from "./ReportDrawer";
import adminService from "../../../shared/api/adminService";
import { useResource } from "../../../shared/hooks";

const noPlans = async () => [];
const loadPlans = async () => {
  const plans = await adminService.packages();
  if (!Array.isArray(plans)) throw new Error("Invalid plan catalog");
  return plans.filter((plan) => Number.isSafeInteger(Number(plan.id)) && Number(plan.id) > 0);
};

const choices = {
  status: ["ACTIVE", "DISABLED", "INACTIVE", "PUBLISHED", "DRAFT", "UNPUBLISHED", "ARCHIVED", "PENDING_PAYMENT", "EXPIRED", "REPLACED", "FAILED", "UNMATCHED", "PENDING_REVIEW", "AMOUNT_MISMATCH", "DUPLICATE", "REJECTED"],
  eventType: [
    "WEDDING",
    "ENGAGEMENT",
    "BIRTHDAY",
    "ANNIVERSARY",
    "HOUSEWARMING",
    "CORPORATE",
    "OTHER",
  ],
  moderationStatus: ["ACTIVE", "HIDDEN", "REPORTED", "SUSPENDED"],
  paymentType: ["TEMPLATE", "SUBSCRIPTION"],
  paymentStatus: [
    "PENDING",
    "QR_CREATED",
    "CHECKOUT_CREATED",
    "PAID_PENDING_REVIEW",
    "REVIEW_REQUIRED",
    "PAID",
    "FAILED",
    "CANCELLED",
    "EXPIRED",
    "REJECTED",
    "UNKNOWN",
  ],
  currency: ["USD", "KHR"],
  source: ["ADMIN_CREATED", "SELF_REGISTERED", "OAUTH_GOOGLE", "OAUTH_TELEGRAM", "LEGACY_UNKNOWN"],
};
const statusByReport = {
  invitations: ["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"],
  engagement: ["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"],
  users: ["ACTIVE", "DISABLED"],
  templates: ["ACTIVE", "INACTIVE"],
  subscriptions: [
    "ACTIVE",
    "PENDING_PAYMENT",
    "REVIEW_REQUIRED",
    "EXPIRED",
    "REPLACED",
    "SCHEDULED",
    "REVOKED",
  ],
};
export default function ReportFilters({
  definition,
  params,
  onQuery,
  onReset,
  lang,
}) {
  const [open, setOpen] = useState(false),
    form = useRef(null);
  const text = (key) => workspaceText(key, lang);
  const supportsPlans = definition.filters.includes("packageId");
  const { data: plans, loading: plansLoading, error: plansError, reload: retryPlans } = useResource(supportsPlans ? loadPlans : noPlans);
  const planStatusId = useId();
  const selectedPlan = params.get("packageId") || "";
  const planOptions = plans || [];
  const planName = (id) => {
    const plan = planOptions.find((item) => String(item.id) === String(id));
    return plan?.packageName || plan?.code || `${text("plan")} #${id}`;
  };
  const planStatus = plansLoading ? text("plansLoading") : plansError ? text("plansError") : !planOptions.length ? text("plansEmpty") : "";
  const filterName = (key) => key === "packageId" ? text("planType") : text(key);
  const filterValue = (key) => key === "packageId" ? planName(params.get(key)) : valueLabel(params.get(key), lang);
  const primary = ["source", "status", "paymentStatus"].find((key) =>
    definition.filters.includes(key),
  );
  const advanced = definition.filters.filter(
    (key) => key !== "search" && key !== primary && key !== "packageId",
  );
  const active = definition.filters.filter((key) => params.get(key));
  const dimension =
    params.get("dateDimension") || definition.defaultDateDimension;
  const dimensionChanged = dimension !== definition.defaultDateDimension;
  const count =
    advanced.filter((key) => params.get(key)).length +
    Number(dimensionChanged) +
    Number(params.get("preset") === "custom");
  const options = (key) => {
    if (key === "source" && definition.code === "subscriptions") return ["ADMIN_GRANT", "PAID_ORDER"];
    return key === "status" ? statusByReport[definition.code] || choices.status : choices[key];
  };
  const openFilters = () => { form.current?.reset(); setOpen(true); };
  const select = (key, quick = false) => (
    <label key={key}>
      {text(key)}
      <select
        name={key}
        aria-label={text(key)}
        {...(quick
          ? {
              value: params.get(key) || "",
              onChange: (event) =>
                onQuery({ [key]: event.target.value, page: 0 }),
            }
          : { defaultValue: params.get(key) || "" })}
      >
        <option value="">{text("all")}</option>
        {options(key).map((value) => (
          <option value={value} key={value}>
            {valueLabel(value, lang)}
          </option>
        ))}
      </select>
    </label>
  );
  const presetButtons = ["today", "last7", "last30", "last90", "thisMonth", "thisYear"];
  const activePreset = params.get("preset") || "custom";
  return (
    <section className="kr-toolbar" aria-label={text("period")}>
      <div className="kr-toolbar-row">
        <div className="kr-preset-pills" role="group" aria-label={text("period")}>
          {presetButtons.map((key) => (
            <button
              key={key}
              type="button"
              className="kr-preset-pill"
              aria-pressed={activePreset === key}
              onClick={() =>
                onQuery({
                  preset: key,
                  ...reportPreset(key),
                  page: 0,
                })
              }
            >
              {text(key)}
            </button>
          ))}
          <button
            type="button"
            className="kr-preset-pill"
            aria-pressed={!presetButtons.includes(activePreset)}
            onClick={openFilters}
          >
            {text("custom")}
          </button>
        </div>

        <div className="kr-toolbar-controls">
          {definition.filters.includes("search") && (
            <form
              className="kr-search-form"
              key={`search-${params.get("search") || ""}`}
              onSubmit={(event) => {
                event.preventDefault();
                onQuery({
                  search: new FormData(event.currentTarget).get("search").trim(),
                  page: 0,
                });
              }}
            >
              <input
                name="search"
                type="search"
                aria-label={text("search")}
                maxLength={160}
                defaultValue={params.get("search") || ""}
                placeholder={text("search")}
              />
              <button type="submit" aria-label={text("apply")}>
                <Search size={15} aria-hidden="true" />
              </button>
            </form>
          )}
          {primary && select(primary, true)}
          {supportsPlans && (
            <label className="report-plan-filter">
              {text("planType")}
              <select
                name="packageId"
                aria-label={text("planType")}
                aria-describedby={planStatus ? planStatusId : undefined}
                value={selectedPlan}
                disabled={plansLoading || plansError}
                onChange={(event) => onQuery({ packageId: event.target.value, page: 0 })}
              >
                <option value="">{text("allPlans")}</option>
                {selectedPlan && !planOptions.some((plan) => String(plan.id) === selectedPlan) && <option value={selectedPlan}>{planName(selectedPlan)}</option>}
                {planOptions.map((plan) => <option key={plan.id} value={String(plan.id)}>{planName(plan.id)}</option>)}
              </select>
            </label>
          )}
          <ActionButton
            onClick={openFilters}
            className="kr-more-filters"
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            {text("moreFilters")}
            <span className="report-count" aria-hidden={count === 0}>{count}</span>
          </ActionButton>
        </div>
      </div>

      {supportsPlans && planStatus && (
        <p id={planStatusId} className="report-muted" role={plansError ? "alert" : "status"}>
          {planStatus}{" "}
          {plansError && <button type="button" className="report-text-button" onClick={retryPlans}>{text("retry")}</button>}
        </p>
      )}

      {(definition.filters.length > 0 || definition.dateDimensions.length > 1) && (
        <div className="report-filter-summary">
        <div className="report-filter-chips" aria-label={text("clearFilters")}>
          {active.map((key) => (
            <button
              type="button"
              key={key}
              onClick={() => onQuery({ [key]: "", page: 0 })}
              aria-label={`${text("removeFilter")}: ${filterName(key)} ${filterValue(key)}`}
            >
              {filterName(key)}: {filterValue(key)}
              <X size={13} aria-hidden="true" />
            </button>
          ))}
          {dimensionChanged && (
            <button
              type="button"
              onClick={() => onQuery({ dateDimension: "", page: 0 })}
            >
              {text("dimension")}: {text(dimension)}
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
        {(active.length > 0 || dimensionChanged) && (
          <button type="button" className="report-text-button" onClick={onReset}>
            {text("clearFilters")}
          </button>
        )}
        </div>
      )}
      <ReportDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={text("moreFilters")}
        lang={lang}
      >
        <form
          ref={form}
          key={params.toString()}
          className="report-advanced-form"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget),
              from = data.get("from"),
              to = addDays(data.get("through"), 1);
            const patch = {
              from,
              to,
              preset:
                from === params.get("from") && to === params.get("to")
                  ? params.get("preset")
                  : "custom",
              dateDimension: data.get("dateDimension"),
              page: 0,
            };
            for (const key of advanced) patch[key] = data.get(key);
            onQuery(patch);
            setOpen(false);
          }}
        >
          <fieldset>
            <legend>{text("period")}</legend>
            <div className="report-date-fields">
              <label>
                {text("from")}
                <input
                  name="from"
                  type="date"
                  required
                  defaultValue={params.get("from") || ""}
                  onChange={(event) => {
                    form.current.elements.through.min = event.target.value;
                  }}
                />
              </label>
              <label>
                {text("through")}
                <input
                  name="through"
                  type="date"
                  required
                  min={params.get("from") || ""}
                  defaultValue={addDays(params.get("to"), -1)}
                />
              </label>
            </div>
          </fieldset>
          <label>
            {text("dimension")}
            <select name="dateDimension" defaultValue={dimension}>
              {definition.dateDimensions.map((key) => (
                <option key={key} value={key}>
                  {text(key)}
                </option>
              ))}
            </select>
          </label>
          {advanced.map((key) =>
            options(key) ? (
              select(key)
            ) : (
              <label key={key}>
                {text(key)}
                <input
                  name={key}
                  type={key === "packageId" ? "number" : "text"}
                  min={key === "packageId" ? 1 : undefined}
                  maxLength={80}
                  defaultValue={params.get(key) || ""}
                />
              </label>
            ),
          )}
          <footer className="report-drawer-footer">
            <ActionButton type="button" onClick={() => setOpen(false)}>
              {text("cancel")}
            </ActionButton>
            <button type="submit" className="report-primary-button">
              {text("applyFilters")}
            </button>
          </footer>
        </form>
      </ReportDrawer>
    </section>
  );
}
