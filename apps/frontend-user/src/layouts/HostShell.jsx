import { Suspense, useState } from "react";
import { MotionConfig } from "framer-motion";
import { useWorkspacePreferences } from "@/shared/preferences/useWorkspacePreferences";
import RouteLoadingSkeleton from "@/shared/ui/RouteLoadingSkeleton";
import LivingSilkBackdrop from "@/shared/ui/LivingSilkBackdrop";
import { Outlet, useMatch, useParams } from "react-router-dom";
import HostNav from "./components/HostNav";
import HostMobileDock from "./components/HostMobileDock";
import { useLanguageStore } from "@/stores/useLanguageStore";
import "@/shared/styles/workspace-ui.css";
import "./HostShell.css";
import "./OwnerExperience.css";

export default function HostShell() {
    const { eventId } = useParams();
    const [eventTitleSlot, setEventTitleSlot] = useState(null);
    const { motion, density, text } = useWorkspacePreferences(state => state.preferences);
    const language = useLanguageStore((state) => state.lang);
    const eventPreview = useMatch("/app/events/:eventId/preview");
    const legacyPreview = useMatch("/dashboard/invitations/:id/preview");
    const isStudio = Boolean(useMatch("/app/events/:eventId/invitation"));
    const isEventWorkspace = Boolean(eventId);
    const isEventCreation = Boolean(useMatch("/app/events/new"));
    const showHostDock = !isEventWorkspace && !isEventCreation;

    if (eventPreview || legacyPreview) {
        return (
            <div className="dash-wrapper dash-wrapper--preview">
                <Suspense fallback={<RouteLoadingSkeleton />}>
                    <Outlet />
                </Suspense>
            </div>
        );
    }

    return (
        <MotionConfig reducedMotion={motion === "reduce" ? "always" : "user"}>
            <div data-workspace-motion={motion} data-workspace-density={density} data-workspace-text={text} className={`dash-wrapper${isEventWorkspace ? " dash-wrapper--event" : ""}${isStudio ? " dash-wrapper--studio" : ""}${showHostDock ? " dash-wrapper--with-dock" : ""}`}>
                <LivingSilkBackdrop disabled={isStudio} />
                {!isStudio && (
                    <>
                        <a className="host-skip-link" href="#host-main-content">
                            {language === "en" ? "Skip to main content" : "រំលងទៅមាតិកាចម្បង"}
                        </a>
                        <HostNav eventWorkspace={isEventWorkspace} eventTitleRef={setEventTitleSlot} />
                    </>
                )}
                <div id="host-main-content" className="dash-main-scroll" tabIndex={-1}>
                    <Suspense fallback={<RouteLoadingSkeleton />}>
                        <Outlet context={isEventWorkspace && !isStudio ? eventTitleSlot : null} />
                    </Suspense>
                </div>
                {showHostDock && <HostMobileDock />}
            </div>
        </MotionConfig>
    );
}
