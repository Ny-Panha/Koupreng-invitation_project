import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { AppIcon } from "@/shared/icons/iconRegistry";
import { useLanguageStore } from "@/stores/useLanguageStore";
import "./HostMobileDock.css";

const DOCK_ITEMS = [
  { key: "events", path: "/app/events", icon: "home", km: "កម្មវិធី", en: "Events" },
  { key: "create", path: "/app/events/new", icon: "create", km: "បង្កើត", en: "Create" },
  { key: "templates", path: "/templates/browse", icon: "studio", km: "គំរូធៀប", en: "Designs" },
  { key: "packages", path: "/app/packages", icon: "package", km: "កញ្ចប់", en: "Packages" },
  { key: "alerts", path: "/app/notifications", icon: "bell", km: "ដំណឹង", en: "Alerts" },
];

/**
 * Global Host PWA bottom navigation bar for top-level /app/* routes.
 * Yields automatically to EventWorkspace's .event-mobile-dock inside /app/events/:id/*.
 */
export default function HostMobileDock() {
  const { pathname } = useLocation();
  const lang = useLanguageStore((state) => state.lang);
  const en = lang === "en";

  const isActive = (path) =>
    path === "/app/events"
      ? pathname === "/app/events" || pathname === "/dashboard"
      : pathname === path || pathname.startsWith(`${path}/`);

  return (
    <nav
      className="host-mobile-dock"
      aria-label={en ? "Mobile host navigation" : "របារនាំផ្លូវទូរស័ព្ទ"}
    >
      {DOCK_ITEMS.map((item) => {
        const active = isActive(item.path);
        return (
          <Link
            key={item.key}
            to={item.path}
            className={`host-mobile-dock__item${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <motion.span
                layoutId="hostMobileDockIndicator"
                className="host-mobile-dock__indicator"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                aria-hidden="true"
              />
            )}
            <AppIcon name={item.icon} size={18} strokeWidth={active ? 2 : 1.75} />
            <span>{en ? item.en : item.km}</span>
          </Link>
        );
      })}
    </nav>
  );
}
