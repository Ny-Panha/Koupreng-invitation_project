import { useState } from "react";
import { ADMIN_ICON_MAP } from "../../shared/icons/iconConstants";
import { AdminIcon } from "../../shared/icons/iconRegistry";
import {
  ActionButton,
  SearchInput,
  StatCard,
  StatusBadge,
} from "../../shared/ui/AdminUI";
import DetailDrawer from "../../shared/ui/DetailDrawer";
import { Empty, ErrorState } from "../../shared/ui/States";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import "./DesignGalleryPage.css";

const ADMIN_DIRECTIONS = [
  {
    id: "swiss-jade",
    badge: "SELECTED DIRECTION A",
    title: "SILK OS — Swiss Jade Precision",
    subtitle: "Hairline cards without heavy left stripes, tabular KPIs, responsive drawer-to-sheet on mobile.",
  },
  {
    id: "terminal-grid",
    badge: "ALTERNATIVE DIRECTION B",
    title: "Monochrome Terminal Grid",
    subtitle: "Zero-radius wireframe blocks with monospace section labels (rejected due to Khmer density legibility).",
  },
];

export default function DesignGalleryPage() {
  const { lang, toggleLang } = useAdminLanguage();
  const isEn = lang === "en";
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [search, setSearch] = useState("ABA");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDark = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.setAttribute("data-color-mode", next ? "dark" : "light");
    setDark(next);
  };

  const icons = Object.entries(ADMIN_ICON_MAP);

  return (
    <div className="ka-gallery">
      <header className="ka-gallery__head">
        <div>
          <span className="ka-gallery__eyebrow">SILK OS V8.6 · ADMIN PWA GALLERY (DEV-ONLY)</span>
          <h1>{isEn ? "Admin Operational Architecture & State Sheet" : "វិចិត្រសាលរចនាប្រព័ន្ធរដ្ឋបាល V8.6"}</h1>
        </div>
        <div className="ka-gallery__actions">
          <ActionButton onClick={toggleLang}>{isEn ? "ខ្មែរ" : "English"}</ActionButton>
          <ActionButton onClick={toggleDark}>
            <AdminIcon name={dark ? "sun" : "moon"} size="sm" />
            <span>{dark ? "Light" : "Dark"}</span>
          </ActionButton>
          <ActionButton variant="primary" onClick={() => setDrawerOpen(true)}>
            <AdminIcon name="view" size="sm" /> Open Drawer / Bottom Sheet
          </ActionButton>
        </div>
      </header>

      <section className="ka-gallery__grid">
        {ADMIN_DIRECTIONS.map((dir) => (
          <article key={dir.id} className={`ka-gallery-dir ka-gallery-dir--${dir.id}`}>
            <span className={`ka-gallery-badge${dir.id === "swiss-jade" ? " is-active" : ""}`}>
              {dir.badge}
            </span>
            <h2>{dir.title}</h2>
            <p>{dir.subtitle}</p>
            <div className={`ka-gallery-preview ka-gallery-preview--${dir.id}`}>
              <div className="ka-gallery-kpis">
                <div><small>Payments</small><strong>$4,280</strong></div>
                <div><small>Pending Review</small><strong>3</strong></div>
                <div><small>Events</small><strong>412</strong></div>
              </div>
              <div className="ka-gallery-row">
                <span>INV-8492 · Dara &amp; Sokha</span>
                <StatusBadge status="PAID_PENDING_REVIEW" />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="ka-gallery__states">
        <h2>Shared Operational Primitives &amp; States</h2>
        <div className="ka-gallery__cards">
          <StatCard label="Revenue USD" value="$12,480" hint="+18.4% MoM" />
          <StatCard label="Revenue KHR" value="51,168,000 ៛" hint="Separated currency rail" />
          <div className="card space-y-3">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search orders or users..."
            />
            <div className="flex flex-wrap gap-2">
              <StatusBadge status="PAID" />
              <StatusBadge status="PAID_PENDING_REVIEW" />
              <StatusBadge status="FAILED" />
              <StatusBadge status="DRAFT" />
            </div>
          </div>
        </div>
        <div className="ka-gallery__split">
          <Empty label="No pending escalations · All manual checks clear" />
          <ErrorState message="Fixture preview error recovery banner" onRetry={() => {}} />
        </div>
      </section>

      <section className="ka-gallery__states">
        <h2>SILK OS Icon Registry ({icons.length} Operational Symbols)</h2>
        <div className="ka-gallery__icons">
          {icons.map(([name]) => (
            <div key={name} className="ka-gallery__icon-item">
              <AdminIcon name={name} size="md" />
              <code>{name}</code>
            </div>
          ))}
        </div>
      </section>

      <DetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Payment Verification Drawer"
        subtitle="Adapts into slide-up bottom sheet under 640px"
      >
        <p className="text-sm text-[var(--ui-theme-muted)]">
          Verified server-side payment audit state &amp; receipt timeline appear here.
        </p>
      </DetailDrawer>
    </div>
  );
}
