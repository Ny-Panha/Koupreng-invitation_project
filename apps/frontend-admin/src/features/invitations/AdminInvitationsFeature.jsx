import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Eye, Globe, Lock, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import {
  ActionButton,
  AdminPageHeader,
  ConfirmDialog,
  DataTable,
  DetailDrawer,
  ErrorState,
  FilterTabs,
  Loading,
  SearchInput,
  StatCard,
  StatusBadge,
  Toast,
} from "../../shared/ui";
import { useResource, useToast } from "../../shared/hooks";
import { formatDate, formatDateTime } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminService from "../../shared/api/adminService";

export default function AdminInvitationsFeature() {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const { data, setData, loading, refreshing, error, reload } = useResource(adminService.invitations);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [moderationFilter, setModerationFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");
  const { toast, show, clear } = useToast();

  const counts = useMemo(() => {
    const rows = data || [];
    return {
      total: rows.length,
      published: rows.filter((r) => String(r.status || "").toUpperCase() === "PUBLISHED").length,
      draft: rows.filter((r) => String(r.status || "").toUpperCase() === "DRAFT").length,
      hidden: rows.filter((r) => ["HIDDEN", "RESTRICTED"].includes(String(r.moderationStatus || "").toUpperCase())).length,
    };
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((inv) => {
      if (statusFilter !== "ALL" && String(inv.status || "").toUpperCase() !== statusFilter) return false;
      const moderation = String(inv.moderationStatus || "ACTIVE").toUpperCase();
      if (moderationFilter === "RESTRICTED_OR_HIDDEN") {
        if (!["HIDDEN", "RESTRICTED"].includes(moderation)) return false;
      } else if (moderationFilter !== "ALL" && moderation !== moderationFilter) return false;
      if (!q) return true;
      return [inv.id, inv.title, inv.slug, inv.eventType, inv.templateCode, inv.venueName, inv.ownerEmail]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [data, query, statusFilter, moderationFilter]);

  const handleModerate = async (reason) => {
    if (!confirmAction) return;
    setBusy(true);
    setModalError("");
    try {
      let updated;
      if (confirmAction.kind === "moderation") {
        updated = await adminService.moderateInvitation(confirmAction.item.id, {
          status: confirmAction.targetStatus,
          reason,
        });
      } else {
        updated = await adminService.updateInvitationStatus(confirmAction.item.id, confirmAction.targetStatus);
      }
      setData((prev) => (prev || []).map((row) => (row.id === updated.id ? updated : row)));
      if (selected?.id === updated.id) setSelected(updated);
      setConfirmAction(null);
      show(en ? "Invitation state updated and audited." : "បានធ្វើបច្ចុប្បន្នភាពស្ថានភាពសំបុត្រ និងកត់ត្រាទុក។");
    } catch (err) {
      setModalError(err?.message || (en ? "Action failed." : "សកម្មភាពបរាជ័យ។"));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: en ? "Event / Invitation" : "កម្មវិធី / សំបុត្រអញ្ជើញ",
      wrap: true,
      render: (row) => (
        <div className="min-w-0">
          <div className="font-semibold text-[var(--ui-theme-ink)] truncate max-w-[260px]">
            {row.title || row.slug || `#${row.id}`}
          </div>
          <div className="text-xs text-[var(--ui-theme-muted)] font-mono">
            /{row.slug || row.id} · {row.eventType || "EVENT"}
          </div>
        </div>
      ),
    },
    {
      key: "owner",
      header: en ? "Owner" : "ម្ចាស់កម្មវិធី",
      render: (row) =>
        row.userId ? (
          <Link to={`/users/${row.userId}`} className="text-xs font-semibold text-[var(--ui-theme-link)] hover:underline">
            {row.ownerEmail || `User #${row.userId}`}
          </Link>
        ) : (
          <span className="text-xs text-[var(--ui-theme-muted)]">{row.ownerEmail || "—"}</span>
        ),
    },
    {
      key: "eventDate",
      header: en ? "Event Date" : "កាលបរិច្ឆេទកម្មវិធី",
      render: (row) => <span className="tabular-nums text-xs">{formatDate(row.eventDate, lang)}</span>,
    },
    {
      key: "status",
      header: en ? "Publish" : "ការផ្សាយ",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "moderation",
      header: en ? "Moderation" : "ការត្រួតពិនិត្យ",
      render: (row) => <StatusBadge status={row.moderationStatus || "ACTIVE"} />,
    },
    {
      key: "actions",
      header: en ? "Actions" : "សកម្មភាព",
      align: "right",
      render: (row) => (
        <ActionButton size="sm" variant="ghost" onClick={() => setSelected(row)}>
          <Eye size={14} aria-hidden="true" />
          <span>{en ? "Inspect" : "ពិនិត្យ"}</span>
        </ActionButton>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        title={en ? "Events & Invitations" : "កម្មវិធី និងសំបុត្រអញ្ជើញ"}
        actions={
          <ActionButton variant="ghost" size="sm" onClick={reload}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{en ? "Refresh" : "ផ្ទុកឡើងវិញ"}</span>
          </ActionButton>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="rounded-[var(--ui-radius-panel)] bg-[#172723] p-5 text-[#eaf5f0]" aria-labelledby="invitation-moderation-title">
          <div className="flex items-center gap-2">
            <ShieldAlert size={17} aria-hidden="true" />
            <h2 id="invitation-moderation-title" className="text-sm font-semibold">{en ? "Moderation queue" : "ជួរត្រួតពិនិត្យ"}</h2>
          </div>
          <p className="my-3 font-mono text-3xl font-semibold">{data ? counts.hidden : "—"}</p>
          <button type="button" className="min-h-9 text-start text-sm font-semibold text-[#a5e6d0] hover:underline"
            disabled={!data} aria-pressed={moderationFilter === "RESTRICTED_OR_HIDDEN"}
            onClick={() => { setStatusFilter("ALL"); setModerationFilter(moderationFilter === "RESTRICTED_OR_HIDDEN" ? "ALL" : "RESTRICTED_OR_HIDDEN"); }}>
            {en ? "Show restricted and hidden invitations" : "មើលសំបុត្រដែលបានរឹតបន្តឹង និងលាក់"}
          </button>
        </section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label={en ? "Total events" : "កម្មវិធីសរុប"} value={counts.total} tone="bronze" icon={Calendar} />
        <StatCard label={en ? "Published" : "បានផ្សាយ"} value={counts.published} tone="emerald" icon={Globe} />
        <StatCard label={en ? "Drafts" : "សេចក្តីព្រាង"} value={counts.draft} tone="purple" icon={Lock} />
        </div>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <SearchInput
              value={query}
              onChange={setQuery}
              onClear={() => setQuery("")}
              placeholder={en ? "Search title, slug, template, or venue..." : "ស្វែងរកចំណងជើង slug ឬទីតាំង..."}
              className="flex-1 min-w-[220px]"
            />
            <select
              className="select"
              value={moderationFilter}
              onChange={(e) => setModerationFilter(e.target.value)}
              aria-label={en ? "Filter by moderation status" : "ចម្រោះតាមការត្រួតពិនិត្យ"}
            >
              <option value="ALL">{en ? "All moderation" : "គ្រប់ស្ថានភាពត្រួតពិនិត្យ"}</option>
              <option value="ACTIVE">{en ? "Active" : "សកម្ម"}</option>
              <option value="HIDDEN">{en ? "Hidden" : "បានលាក់"}</option>
              <option value="RESTRICTED_OR_HIDDEN">{en ? "Restricted or hidden" : "បានរឹតបន្តឹង ឬលាក់"}</option>
            </select>
          </div>

          <FilterTabs
            active={statusFilter}
            onChange={setStatusFilter}
            items={[
              { key: "ALL", label: `${en ? "All" : "ទាំងអស់"} (${counts.total})` },
              { key: "PUBLISHED", label: `${en ? "Published" : "បានផ្សាយ"} (${counts.published})` },
              { key: "DRAFT", label: `${en ? "Draft" : "ព្រាង"} (${counts.draft})` },
            ]}
          />
        </div>

        {loading ? (
          <Loading />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            getRowKey={(r) => r.id}
            selectedKey={selected?.id}
            emptyLabel={en ? "No invitations match your filters." : "មិនមានសំបុត្រអញ្ជើញត្រូវនឹងការស្វែងរកទេ។"}
            ariaLabel={en ? "Platform invitations table" : "តារាងសំបុត្រអញ្ជើញ"}
          />
        )}
      </section>

      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || selected?.slug || ""}
        subtitle={selected ? `Invitation #${selected.id} · ${selected.eventType || "EVENT"}` : ""}
        footer={
          selected && (
            <ActionButton size="sm" onClick={() => setSelected(null)}>
              {en ? "Close" : "បិទ"}
            </ActionButton>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-4 text-xs">
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Slug" : "Slug"}</dt>
                <dd className="font-mono font-semibold mt-0.5">{selected.slug || "—"}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Template" : "គំរូ"}</dt>
                <dd className="font-mono font-semibold mt-0.5">{selected.templateCode || selected.templateId || "—"}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Event Date" : "កាលបរិច្ឆេទ"}</dt>
                <dd className="font-semibold mt-0.5 tabular-nums">{formatDate(selected.eventDate, lang)}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Venue" : "ទីតាំង"}</dt>
                <dd className="font-semibold mt-0.5">{selected.venueName || "—"}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Publish state" : "ស្ថានភាពផ្សាយ"}</dt>
                <dd className="mt-1"><StatusBadge status={selected.status} /></dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Moderation" : "ការត្រួតពិនិត្យ"}</dt>
                <dd className="mt-1"><StatusBadge status={selected.moderationStatus || "ACTIVE"} /></dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Created" : "បង្កើតនៅ"}</dt>
                <dd className="mt-0.5 tabular-nums">{formatDateTime(selected.createdAt, lang)}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Owner" : "ម្ចាស់កម្មវិធី"}</dt>
                <dd className="mt-0.5">
                  {selected.userId ? (
                    <Link to={`/users/${selected.userId}`} className="font-semibold text-[var(--ui-theme-link)] hover:underline">
                      {en ? `View Customer #${selected.userId}` : `មើលគណនី #${selected.userId}`}
                    </Link>
                  ) : "—"}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-[var(--ui-theme-border)] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ui-theme-ink)]">
                <ShieldCheck size={15} className="text-[var(--ui-theme-gold)]" aria-hidden="true" />
                <span>{en ? "Moderation & visibility controls" : "ការគ្រប់គ្រងការត្រួតពិនិត្យ"}</span>
              </div>
              <p className="text-xs text-[var(--ui-theme-muted)]">
                {en
                  ? "Every moderation change requires a documented audit reason and never silently modifies event content."
                  : "រាល់ការផ្លាស់ប្តូរត្រូវការមូលហេតុច្បាស់លាស់ និងត្រូវបានកត់ត្រាទុកក្នុងប្រព័ន្ធ។"}
              </p>
              <div className="flex flex-wrap gap-2">
                {(selected.moderationStatus || "ACTIVE") !== "HIDDEN" ? (
                  <ActionButton
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setModalError("");
                      setConfirmAction({ kind: "moderation", targetStatus: "HIDDEN", item: selected });
                    }}
                  >
                    {en ? "Hide invitation" : "លាក់សំបុត្រអញ្ជើញ"}
                  </ActionButton>
                ) : (
                  <ActionButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setModalError("");
                      setConfirmAction({ kind: "moderation", targetStatus: "ACTIVE", item: selected });
                    }}
                  >
                    {en ? "Restore active" : "ស្តារឡើងវិញ"}
                  </ActionButton>
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleModerate}
        danger={confirmAction?.targetStatus === "HIDDEN"}
        busy={busy}
        error={modalError}
        reasonRequired={confirmAction?.kind === "moderation"}
        title={
          confirmAction?.targetStatus === "HIDDEN"
            ? en ? "Hide invitation from public access" : "លាក់សំបុត្រអញ្ជើញពីសាធារណៈ"
            : en ? "Restore invitation visibility" : "ស្តារសំបុត្រអញ្ជើញឡើងវិញ"
        }
        description={
          confirmAction?.targetStatus === "HIDDEN"
            ? en
              ? "Public guests will no longer be able to view this invitation until restored."
              : "ភ្ញៀវនឹងមិនអាចមើលសំបុត្រនេះបានទេ រហូតដល់ត្រូវបានស្តារឡើងវិញ។"
            : en
            ? "Restore this invitation to ACTIVE moderation status."
            : "ស្តារស្ថានភាពត្រួតពិនិត្យនៃសំបុត្រនេះទៅ ACTIVE។"
        }
        summaryRows={
          confirmAction
            ? [
                [en ? "Title" : "ចំណងជើង", confirmAction.item.title || confirmAction.item.slug || `#${confirmAction.item.id}`],
                [en ? "Target status" : "ស្ថានភាពថ្មី", confirmAction.targetStatus],
              ]
            : []
        }
        confirmLabel={en ? "Apply moderation" : "អនុវត្ត"}
      />

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
