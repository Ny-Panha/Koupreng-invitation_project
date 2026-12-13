import { NavLink } from "react-router-dom";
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
  const lang = useLanguageStore((state) => state.lang);
  const en = lang === "en";

  return (
    <nav
      className="host-mobile-dock"
      aria-label={en ? "Mobile host navigation" : "របារនាំផ្លូវទូរស័ព្ទ"}
    >
      {DOCK_ITEMS.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            end
            className="host-mobile-dock__item"
          >
            <AppIcon name={item.icon} size={18} />
            <span>{en ? item.en : item.km}</span>
          </NavLink>
      ))}
    </nav>
  );
}
