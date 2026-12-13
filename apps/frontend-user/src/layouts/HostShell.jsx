import { Suspense } from "react";
import RouteLoadingSkeleton from "@/shared/ui/RouteLoadingSkeleton";
import LivingSilkBackdrop from "@/shared/ui/LivingSilkBackdrop";
import { Outlet, useLocation } from "react-router-dom";
import HostNav from "./components/HostNav";
import HostMobileDock from "./components/HostMobileDock";
import { useLanguageStore } from "@/stores/useLanguageStore";
import "@/shared/styles/workspace-ui.css";
import "./HostShell.css";
import "./OwnerExperience.css";

export default function HostShell() {
    const location = useLocation();
    const language = useLanguageStore((state) => state.lang);
    const isPreview = location.pathname.replace(/\/+$/,'').endsWith("/preview");
    const isStudio = /^\/app\/events\/\d+\/invitation\/?$/.test(location.pathname);
    const isEventWorkspace = /^\/app\/events\/\d+(?:\/|$)/.test(location.pathname);
    const isEventCreation = /^\/app\/events\/new\/?$/.test(location.pathname);
    const showHostDock = !isEventWorkspace && !isEventCreation;

    if (isPreview) {
        return (
            <div className="dash-wrapper dash-wrapper--preview">
                <Suspense fallback={<RouteLoadingSkeleton />}>
                    <Outlet />
                </Suspense>
            </div>
        );
    }

    return (
        <div className={`dash-wrapper${isEventWorkspace ? " dash-wrapper--event" : ""}${isStudio ? " dash-wrapper--studio" : ""}${showHostDock ? " dash-wrapper--with-dock" : ""}`}>
            <LivingSilkBackdrop disabled={isStudio} />
            {!isStudio && (
                <>
                    <a className="host-skip-link" href="#host-main-content">
                        {language === "en" ? "Skip to main content" : "រំលងទៅមាតិកាចម្បង"}
                    </a>
                    <HostNav />
                </>
            )}
            <div id="host-main-content" className="dash-main-scroll" tabIndex={-1}>
                <Suspense fallback={<RouteLoadingSkeleton />}>
                    <Outlet />
                </Suspense>
            </div>
            {showHostDock && <HostMobileDock />}
        </div>
    );
}
