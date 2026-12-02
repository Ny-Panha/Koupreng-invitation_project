import {
  Calendar,
  Crown,
  FileText,
  Globe,
  Info,
  Layers,
  Mail,
  Power,
  Sliders,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import AdminDialog from "../../layouts/components/AdminDialog";
import { FEATURE_LIST, INTERVALS, PACKAGE_PRESETS } from "./packageCatalogMeta";

export function PlanToggleSwitch({ checked, onChange, label, sublabel, icon: Icon }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-full text-left flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
        checked
          ? "bg-[var(--ui-theme-gold-soft)] border-[color-mix(in_srgb,var(--ui-theme-gold)_45%,transparent)]"
          : "bg-[var(--ui-theme-raised)] border-[var(--ui-theme-border)] hover:border-[var(--ui-theme-border-strong)]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
              checked
                ? "bg-[var(--ui-theme-primary)] text-[var(--ui-theme-primary-ink)] font-bold"
                : "bg-[var(--ui-theme-subtle)] text-[var(--ui-theme-muted)]"
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div className="min-w-0">
          <span className="text-xs font-bold text-[var(--ui-theme-ink)] block truncate">{label}</span>
          {sublabel && (
            <span className="text-[11px] text-[var(--ui-theme-muted)] block truncate mt-0.5">{sublabel}</span>
          )}
        </div>
      </div>

      <div
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ml-3 ${
          checked ? "bg-[var(--ui-theme-primary)]" : "bg-[var(--ui-theme-border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ease-in-out ${
            checked ? "translate-x-4.5" : "translate-x-1"
          }`}
        />
      </div>
    </button>
  );
}

export default function PackageEditorModal({
  open,
  onClose,
  drawerTrigger,
  editingId,
  form,
  setField,
  handleNameChange,
  applyPreset,
  activeTab,
  setActiveTab,
  enabledFeaturesCount,
  busyId,
  onSubmit,
  lang,
  t,
}) {
  if (!open) return null;

  return (
    <AdminDialog
      label={editingId ? t("packages.modalEditTitle", "Edit package") : t("packages.modalCreateTitle", "New package")}
      onClose={onClose}
      returnFocusRef={drawerTrigger}
      className="w-full max-w-2xl p-0 rounded-2xl bg-transparent"
    >
      <div
        className="w-full max-w-2xl bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] rounded-2xl shadow-2xl flex flex-col border border-[var(--ui-theme-border)] max-h-[90vh] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[var(--ui-theme-border)] flex items-center justify-between shrink-0 bg-[var(--ui-theme-raised)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">
                  {editingId
                    ? `${t("packages.modalEditTitle", "កែសម្រួលកញ្ចប់:")} ${form.packageName || "—"}`
                    : t("packages.modalCreateTitle", "បង្កើតកញ្ចប់សេវាថ្មី")}
                </h2>
                {form.code && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)]">
                    {form.code}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--ui-theme-muted)] mt-0.5">
                {editingId
                  ? t("packages.modalEditSub", "កែប្រែព័ត៌មានកញ្ចប់ កូតា និងសិទ្ធិមុខងារ")
                  : t("packages.modalCreateSub", "បន្ថែម Subscription Package ថ្មីសម្រាប់ User")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Close")}
            className="h-10 w-10 rounded-xl flex items-center justify-center text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)] hover:bg-[var(--ui-theme-hover)] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs Navigation */}
        <div className="px-6 pt-3 pb-2 border-b border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] shrink-0">
          <div className="flex items-center gap-2 p-1 rounded-xl bg-[var(--ui-theme-subtle)]">
            {[
              ["basic", FileText, t("packages.basicInfoSec", "១. ព័ត៌មានទូទៅ"), null],
              ["quotas", Sliders, t("packages.quotasSec", "២. កូតាកំណត់"), null],
              ["features", Crown, t("packages.featuresSec", "៣. មុខងារពិសេស"), enabledFeaturesCount],
            ].map(([tabKey, TabIcon, label, badge]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === tabKey
                    ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-primary)] shadow-xs"
                    : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {badge !== null && (
                  <span className="text-[10px] px-1.5 rounded-full bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)] font-extrabold">
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={onSubmit} id="package-form" className="flex-1 overflow-y-auto p-6">
          {activeTab === "basic" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--ui-theme-gold-soft)] border border-[color-mix(in_srgb,var(--ui-theme-gold)_28%,transparent)]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-theme-gold)] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t("packages.quickPresets", "១. ជ្រើសរើសគំរូរហ័ស (QUICK PRESETS)")}</span>
                  </span>
                  <span className="text-[10px] text-[var(--ui-theme-muted)]">
                    {t("packages.quickPresetsSub", "ចុច ១ Click បំពេញគ្រប់ប្រឡោះ")}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {PACKAGE_PRESETS.map((preset) => {
                    const isCurrent = form.code === preset.code;
                    return (
                      <button
                        key={preset.code}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                          isCurrent
                            ? "bg-[var(--ui-theme-primary)] text-[var(--ui-theme-primary-ink)] border-[var(--ui-theme-primary)]"
                            : "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] border-[var(--ui-theme-border)] hover:border-[var(--ui-theme-gold)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="package-packageName" className="block text-xs font-semibold mb-1.5">
                    {t("packages.packageNameLabel", "២. ឈ្មោះកញ្ចប់")} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="package-packageName"
                    className="text-input w-full font-medium"
                    value={form.packageName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                    placeholder={lang === "en" ? "e.g. Pro, Standard, Enterprise" : "ឧ. Pro, Standard, Enterprise"}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="package-code" className="text-xs font-semibold">
                      {t("packages.packageCodeLabel", "កូដសម្គាល់ (Code)")} <span className="text-rose-500">*</span>
                    </label>
                    {!editingId && (
                      <span className="text-[10px] text-[var(--ui-theme-gold)] font-semibold">Auto-generated</span>
                    )}
                  </div>
                  <input
                    id="package-code"
                    className="text-input w-full uppercase font-mono tracking-wider font-bold"
                    value={form.code}
                    onChange={(e) => setField("code", e.target.value.toUpperCase())}
                    required
                    placeholder={lang === "en" ? "e.g. PRO, FREE, VIP" : "ឧ. PRO, FREE, VIP"}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="package-description" className="block text-xs font-semibold mb-1.5">
                  {t("packages.descriptionLabel", "៣. ការពិពណ៌នាសង្ខេប (Description)")}
                </label>
                <textarea
                  id="package-description"
                  rows={2}
                  className="text-input w-full h-auto py-2.5 resize-none"
                  value={form.description || ""}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder={
                    lang === "en"
                      ? "Explain package benefits and special features..."
                      : "ពន្យល់ពីអត្ថប្រយោជន៍ ឬលក្ខណៈពិសេសនៃកញ្ចប់នេះ..."
                  }
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold">{t("packages.pricingLabel", "៤. តម្លៃកញ្ចប់ (Pricing)")}</label>
                  <button
                    type="button"
                    onClick={() => setField("price", "0.00")}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md transition cursor-pointer ${
                      Number(form.price) === 0
                        ? "bg-[var(--ui-theme-success-soft)] text-[var(--ui-theme-success)] font-bold"
                        : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                    }`}
                  >
                    {Number(form.price) === 0
                      ? t("packages.freePackageOpt", "កញ្ចប់ឥតគិតថ្លៃ (Free $0)")
                      : t("packages.setFreeOpt", "កំណត់ជា Free ($0)")}
                  </button>
                </div>

                <div className="flex rounded-xl border border-[var(--ui-theme-control-border)] overflow-hidden focus-within:border-[var(--ui-theme-focus)] focus-within:ring-2 focus-within:ring-[color-mix(in_srgb,var(--ui-theme-focus)_20%,transparent)] bg-[var(--ui-theme-surface)] transition">
                  <select
                    aria-label={t("packages.currency", "currency")}
                    value={form.currency}
                    onChange={(e) => setField("currency", e.target.value)}
                    className="bg-[var(--ui-theme-subtle)] px-3 py-2 text-xs font-bold border-r border-[var(--ui-theme-border)] outline-none cursor-pointer"
                  >
                    <option value="USD">$ USD</option>
                    <option value="KHR">KHR</option>
                  </select>
                  <input
                    className="flex-1 h-9 bg-transparent px-3.5 text-sm font-bold outline-none"
                    type="number"
                    step="0.01"
                    aria-label={t("packages.price", "price")}
                    value={form.price}
                    onChange={(e) => setField("price", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {t("packages.billingIntervalLabel", "៥. របៀបបង់ប្រាក់ (Billing Interval)")}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {INTERVALS.map((int) => {
                    const isSelected = form.billingInterval === int.value;
                    return (
                      <button
                        key={int.value}
                        type="button"
                        onClick={() => {
                          setField("billingInterval", int.value);
                          setField("durationDays", int.days);
                        }}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs transition cursor-pointer ${
                          isSelected
                            ? "bg-[var(--ui-theme-gold-soft)] border-[var(--ui-theme-gold)] text-[var(--ui-theme-gold)] font-bold"
                            : "bg-[var(--ui-theme-raised)] border-[var(--ui-theme-border)] text-[var(--ui-theme-muted)] hover:border-[var(--ui-theme-border-strong)]"
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5 mb-1" />
                        <span>{lang === "en" ? int.labelEn : int.labelKm}</span>
                        <span className="text-[10px] font-normal">({int.sub})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {t("packages.durationOrderLabel", "៦. សុពលភាព និងលំដាប់បង្ហាញ (Duration & Sort Order)")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="relative">
                      <input
                        className="text-input w-full pr-12 font-medium"
                        type="number"
                        aria-label={t("packages.durationDays", "durationDays")}
                        value={form.durationDays}
                        onChange={(e) => setField("durationDays", e.target.value)}
                        placeholder="365"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-theme-muted)] text-xs font-semibold">
                        {t("packages.days", "ថ្ងៃ")}
                      </span>
                    </div>
                    <span className="text-[10px] text-[var(--ui-theme-muted)] mt-1 block">
                      {t("packages.durationDaysSub", "សុពលភាពជាថ្ងៃ")}
                    </span>
                  </div>

                  <div>
                    <input
                      className="text-input w-full"
                      type="number"
                      aria-label={t("packages.sortOrder", "sortOrder")}
                      value={form.sortOrder}
                      onChange={(e) => setField("sortOrder", e.target.value)}
                      placeholder="0"
                    />
                    <span className="text-[10px] text-[var(--ui-theme-muted)] mt-1 block">
                      {t("packages.sortOrderSub", "លេខលំដាប់បង្ហាញ (Sort Order)")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--ui-theme-border)]">
                <label className="block text-xs font-semibold mb-1.5">
                  {t(
                    "packages.visibilityLabel",
                    lang === "en" ? "7. Public Catalog Visibility" : "៧. ការបង្ហាញជាសាធារណៈ (Public Pricing)"
                  )}
                </label>
                <PlanToggleSwitch
                  checked={Boolean(form.publicVisible)}
                  onChange={(val) => setField("publicVisible", val)}
                  label={
                    lang === "en"
                      ? "List on Public Pricing (/pricing)"
                      : "បង្ហាញលើទំព័រតម្លៃសាធារណៈ (/pricing)"
                  }
                  sublabel={
                    lang === "en"
                      ? "Allow anonymous visitors to view this package without logging in"
                      : "អនុញ្ញាតឱ្យភ្ញៀវទូទៅមើលឃើញកញ្ចប់នេះដោយមិនបាច់ Login"
                  }
                  icon={Globe}
                />
              </div>
            </div>
          )}

          {activeTab === "quotas" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--ui-theme-gold-soft)] border border-[color-mix(in_srgb,var(--ui-theme-gold)_28%,transparent)] text-xs flex items-center gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-[var(--ui-theme-gold)]" />
                <span>{t("packages.quotaBanner", "កំណត់កូតា និងទំហំផ្ទុកសម្រាប់គណនី User ដែលប្រើប្រាស់កញ្ចប់នេះ។")}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  [
                    "maxInvitations",
                    Mail,
                    t("packages.quotaMaxInvites", "ចំនួនសំបុត្រអញ្ជើញអតិបរមា"),
                    t("packages.quotaMaxInvitesSub", "ចំនួនសំបុត្រអញ្ជើញដែល User អាចបង្កើតបាន"),
                    t("packages.invitationsCount", "សំបុត្រ"),
                    "1, 10, 50",
                  ],
                  [
                    "maxGuests",
                    Users,
                    t("packages.quotaMaxGuests", "ចំនួនភ្ញៀវអតិបរមា"),
                    t("packages.quotaMaxGuestsSub", "ចំនួនភ្ញៀវសរុបទាំងអស់ដែលគណនីអាចផ្ទុកបាន"),
                    t("packages.guestsCount", "នាក់"),
                    "100, 500, 2000",
                  ],
                  [
                    "maxGuestsPerInvitation",
                    Users,
                    t("packages.quotaPerInvite", "ភ្ញៀវក្នុង១សំបុត្រអញ្ជើញ"),
                    t("packages.quotaPerInviteSub", "ចំនួនភ្ញៀវអតិបរមាក្នុងសំបុត្រនីមួយៗ"),
                    t("packages.guestsCount", "នាក់"),
                    "40, 100",
                  ],
                  [
                    "maxTeamMembers",
                    Users,
                    t("packages.quotaTeam", "សមាជិកក្រុមជំនួយការ"),
                    t("packages.quotaTeamSub", "ចំនួន Team members អាចសហការគ្នាបាន"),
                    lang === "en" ? "members" : "នាក់",
                    "1, 5",
                  ],
                ].map(([fieldKey, FieldIcon, lbl, sub, unit, ph]) => (
                  <div
                    key={fieldKey}
                    className="p-4 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)]"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <FieldIcon className="h-4 w-4 text-[var(--ui-theme-gold)]" />
                      <label htmlFor={`package-${fieldKey}`} className="text-xs font-bold">
                        {lbl}
                      </label>
                    </div>
                    <p className="text-[11px] text-[var(--ui-theme-muted)] mb-2">{sub}</p>
                    <div className="relative">
                      <input
                        className="text-input w-full pr-14 font-semibold"
                        type="number"
                        id={`package-${fieldKey}`}
                        value={form[fieldKey]}
                        onChange={(e) => setField(fieldKey, e.target.value)}
                        placeholder={ph}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-theme-muted)] text-xs">
                        {unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "features" && (
            <div className="space-y-3">
              <div className="mb-4">
                <PlanToggleSwitch
                  checked={Boolean(form.active)}
                  onChange={(val) => setField("active", val)}
                  label={t("packages.statusActiveLabel", "ស្ថានភាពដំណើរការ (Status: Active)")}
                  sublabel={
                    form.active
                      ? t("packages.statusActiveSub", "កញ្ចប់នេះកំពុងផ្សាយផ្ទាល់ User អាចមើលឃើញ និងទិញបាន")
                      : t("packages.statusInactiveSub", "កញ្ចប់នេះត្រូវបានលាក់បណ្ដោះអាសន្ន")
                  }
                  icon={Power}
                />
              </div>

              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-theme-muted)] px-1 pt-1">
                {t("packages.featureSwitches", "សិទ្ធិប្រើប្រាស់មុខងារនីមួយៗ (Feature Switches)")}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FEATURE_LIST.map(({ key, labelKm, labelEn, label, sublabelKm, sublabelEn, sublabel, icon }) => (
                  <PlanToggleSwitch
                    key={key}
                    checked={Boolean(form[key])}
                    onChange={(val) => setField(key, val)}
                    label={lang === "en" ? labelEn || label : labelKm || label}
                    sublabel={lang === "en" ? sublabelEn || sublabel : sublabelKm || sublabel}
                    icon={icon}
                  />
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--ui-theme-border)] flex items-center justify-between bg-[var(--ui-theme-raised)] shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-[var(--ui-theme-muted)]">
            <span>{t("packages.stepLabel", "ជំហាន:")}</span>
            <span className="font-semibold text-[var(--ui-theme-ink)]">
              {activeTab === "basic"
                ? t("packages.basicInfoSec", "១. ព័ត៌មានទូទៅ")
                : activeTab === "quotas"
                ? t("packages.quotasSec", "២. កូតាកំណត់")
                : t("packages.featuresSec", "៣. មុខងារពិសេស")}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className="btn btn-ghost px-4 py-2">
              {t("packages.cancelBtn", "បោះបង់")}
            </button>
            <button
              type="submit"
              form="package-form"
              disabled={busyId === (editingId || "new")}
              className="btn btn-primary px-5 py-2 font-bold"
            >
              {editingId ? t("packages.saveBtn", "រក្សាទុកការកែប្រែ") : t("packages.createSubmitBtn", "បង្កើតកញ្ចប់ថ្មី")}
            </button>
          </div>
        </div>
      </div>
    </AdminDialog>
  );
}
