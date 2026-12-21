import { useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ActionButton } from "../../../shared/ui/AdminUI";
import { addDays, reportPreset } from "../reportModel";
import { valueLabel, workspaceText } from "../reportWorkspace";
import ReportDrawer from "./ReportDrawer";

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
  const primary = ["source", "status", "paymentStatus"].find((key) =>
    definition.filters.includes(key),
  );
  const advanced = definition.filters.filter(
    (key) => key !== "search" && key !== primary,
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
          <ActionButton
            onClick={openFilters}
            className="kr-more-filters"
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            {text("moreFilters")}
            {count > 0 && <span className="report-count">{count}</span>}
          </ActionButton>
          {(active.length > 0 || dimensionChanged) && (
            <button
              type="button"
              className="report-text-button"
              onClick={onReset}
            >
              {text("clearFilters")}
            </button>
          )}
        </div>
      </div>

      {(active.length > 0 || dimensionChanged) && (
        <div className="report-filter-chips" aria-label={text("clearFilters")}>
          {active.map((key) => (
            <button
              type="button"
              key={key}
              onClick={() => onQuery({ [key]: "", page: 0 })}
              aria-label={`${text("removeFilter")}: ${text(key)} ${valueLabel(params.get(key), lang)}`}
            >
              {text(key)}: {valueLabel(params.get(key), lang)}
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
