import DemoWeddingGift from '../../shared/v10/DemoWeddingGift';
import { useWeddingDemoVariant } from '../../shared/v10/weddingDemoContext';
import InvitationLabel from '@/features/templates/shared/InvitationLabel';
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Heart } from "lucide-react";
import { normalizeTemplateViewModel } from "../../model/templateModel";
import CoverBackground from "../../shared/Openings/CoverBackground";
import SaveTheDate from '../../shared/SaveTheDate';
import KhmerLunarDate from '../../shared/KhmerLunarDate';
import ProgramTimeline from '../../shared/ProgramTimeline';
import GalleryGrid from "../../shared/Gallery/GalleryGrid";
import {
  MandatoryClosingSection,
  TemplateMemoriesSection,
  TemplateWishesSection,
} from "../../shared/v10";
import InvitationMenuSection from "../../shared/menu/InvitationMenuSection";
import RsvpContainer from "../../shared/RSVP/RsvpContainer";
import ScheduleList from "../../shared/EventSchedule/ScheduleList";
import { safeDirections } from "../../shared/invitationFeatures";
import { isTrustedPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";

/**
 * Safe fallback layout for unknown or default template IDs.
 * Ensures the app never crashes when a template slug or ID is unmapped.
 */
export default function DefaultTemplateLayout({
  tpl: tplProp,
  content: contentProp,
  showBack = true,
  backTo = "/templates",
  backLabel = "ត្រឡប់ទៅគំរូទាំងអស់",
  preview = false,
  previewChannel,
  useTemplateLink,
  children,
}) {
  const [liveData, setLiveData] = useState(null);
  const tpl = useMemo(() => {
    return normalizeTemplateViewModel(tplProp, { ...contentProp, ...liveData });
  }, [tplProp, contentProp, liveData]);

  useEffect(() => {
    const channel = previewChannel || readEmbeddedPreviewChannel();
    if (!channel) return undefined;
    const handleMessage = (e) => {
      if (!isTrustedPreviewMessage(e, channel)) return;
      if (e.data?.type === "LIVE_PREVIEW_SYNC" && e.data.data) {
        setLiveData(e.data.data);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [previewChannel]);

  const hasCustomCover = Boolean(tpl.coverBackgroundImage || tpl.coverVideoUrl || tpl.openingVideoUrl);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#faf8f5", color: "#2d3748", fontFamily: "'Kantumruy Pro', 'Noto Serif Khmer', system-ui, sans-serif" }}>
      {showBack && (
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "1rem 1.5rem" }}>
          <Link to={backTo} style={{ color: "#6d28d9", textDecoration: "none", fontSize: "0.875rem", fontWeight: "600", minHeight: "44px", display: "inline-flex", alignItems: "center" }}>
            ← {backLabel}
          </Link>
        </div>
      )}

      <main style={{ maxWidth: "700px", margin: "0 auto", padding: "2rem 1.5rem 6rem", textAlign: "center" }}>
        <div
          style={{
            margin: "1rem 0 2rem",
            position: "relative",
            borderRadius: "24px",
            overflow: "hidden",
            padding: hasCustomCover ? "3.5rem 1.5rem" : "0",
          }}
        >
          <CoverBackground
            content={tpl}
            templateDefault={{ src: "", type: "image" }}
          />
          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ display: "inline-flex", padding: "0.75rem", borderRadius: "50%", background: hasCustomCover ? "rgba(255, 255, 255, 0.9)" : "#ede9fe", color: "#7c3aed", marginBottom: "1rem" }}>
              <Heart size={28} />
            </div>
            <p style={{ letterSpacing: "normal", textTransform: "uppercase", fontSize: "0.85rem", color: hasCustomCover ? "#f3f4f6" : "#6b7280", margin: 0, textShadow: hasCustomCover ? "0 1px 3px rgba(0,0,0,0.6)" : "none" }}><InvitationLabel value={"អាពាហ៍ពិពាហ៍"} /></p>
            <h1 style={{ fontSize: "2.25rem", fontWeight: "700", color: hasCustomCover ? "#ffffff" : "#1f2937", margin: "0.5rem 0", textShadow: hasCustomCover ? "0 2px 8px rgba(0,0,0,0.7)" : "none" }}>
              {tpl.groom} &amp; {tpl.bride}
            </h1>
            {tpl.blessingMessage && (
              <p style={{ fontSize: "1rem", color: hasCustomCover ? "#f9fafb" : "#4b5563", lineHeight: "1.6", maxWidth: "500px", margin: "1rem auto", textShadow: hasCustomCover ? "0 1px 4px rgba(0,0,0,0.6)" : "none" }}>
                {tpl.blessingMessage}
              </p>
            )}

            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: hasCustomCover ? "rgba(255, 255, 255, 0.95)" : "#f3f4f6", padding: "0.5rem 1.25rem", borderRadius: "9999px", marginTop: "1rem", color: "#374151", fontWeight: "600", fontSize: "0.95rem" }}>
              <Calendar size={18} />
              <span>{tpl.dateText}</span>
            </div>
          </div>
        </div>

        {/* Countdown */}
        <div style={{ margin: "2rem auto", padding: "1.5rem", background: "#fff", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
          <h3 style={{ fontSize: "0.95rem", color: "#4b5563", marginBottom: "1rem", fontWeight: "600" }}><InvitationLabel value={"រាប់ថយក្រោយដល់ថ្ងៃពិសេស"} /></h3>
          <KhmerLunarDate content={tpl} />
          {tpl.enabledSections?.countdown !== false && <SaveTheDate content={tpl} showLunarDate={false} />}
        </div>

        {/* Schedule */}
        {tpl.enabledSections?.schedule !== false && tpl.schedule && tpl.schedule.length > 0 && (
          <div style={{ margin: "2rem auto", padding: "1.5rem", background: "#fff", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)", textAlign: "left" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: "600", color: "#1f2937", marginBottom: "1rem", textAlign: "center" }}><InvitationLabel value={"កម្មវិធីពិធីមង្គលការ"} /></h3>
            {tpl.programDays ? <ProgramTimeline content={tpl} /> : <ScheduleList items={tpl.schedule} />}
          </div>
        )}

        {/* Venue */}
        <div style={{ margin: "2rem auto", padding: "1.5rem", background: "#fff", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
          <MapPin size={24} color="#7c3aed" style={{ margin: "0 auto 8px" }} />
          <h3 style={{ fontSize: "1.15rem", fontWeight: "600", color: "#1f2937", margin: "0 0 4px" }}>
            {tpl.venueName}
          </h3>
          <p style={{ color: "#4b5563", fontSize: "0.9rem", margin: 0 }}>
            {tpl.venueHall && `${tpl.venueHall} • `}{tpl.venueAddress}
          </p>
          {(() => {
            const safeMapHref = safeDirections(tpl.googleMapsUrl || tpl.venue?.mapLink || tpl.googleMapUrl);
            if (!safeMapHref) return null;
            return (
              <a
                href={safeMapHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  marginTop: "1rem",
                  padding: "0.6rem 1.25rem",
                  minHeight: "44px",
                  borderRadius: "9999px",
                  background: "#6d28d9",
                  color: "#ffffff",
                  textDecoration: "none",
                  fontWeight: "600",
                  fontSize: "0.875rem",
                }}
              >
                <MapPin size={16} aria-hidden="true" />
                <InvitationLabel value={"មើលទីតាំងលើ Google Maps"} />
              </a>
            );
          })()}
        </div>

        {/* Gallery */}
        {tpl.enabledSections?.gallery !== false && tpl.gallery && tpl.gallery.length > 0 && (
          <div style={{ margin: "2rem auto" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: "600", color: "#1f2937", marginBottom: "1rem" }}><InvitationLabel value={"កម្រងរូបភាព"} /></h3>
            <GalleryGrid images={tpl.gallery} />
          </div>
        )}

        {/* Menu */}
        <InvitationMenuSection content={tpl} english={String(tpl.languageMode).toLowerCase() === "en"} />

        {/* RSVP */}
        <div
          data-preview-section="rsvp"
          style={
            children
              ? { margin: "2.5rem auto", padding: 0, background: "transparent", border: 0, boxShadow: "none" }
              : { margin: "2.5rem auto", padding: "2rem 1.5rem", background: "#fff", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }
          }
        >
          <h3 style={{ fontSize: "1.2rem", fontWeight: "600", color: "#1f2937", marginBottom: "0.5rem" }}><InvitationLabel value={"ឆ្លើយតបការចូលរួម (RSVP)"} /></h3>
          <RsvpContainer children={children} />
        </div>
        <TemplateMemoriesSection content={tpl} english={String(tpl.languageMode).toLowerCase() === "en"} variant="default" />

        <DefaultDemoGift content={tpl} />
        <TemplateWishesSection content={tpl} english={String(tpl.languageMode).toLowerCase() === "en"} variant="default" />
        <MandatoryClosingSection content={tpl} english={String(tpl.languageMode).toLowerCase() === "en"} variant="default" />
      </main>

      {/* Sticky Bottom Actions Bar */}
      {!preview && useTemplateLink && (
        <div className="dl-sticky-bar" style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(8px)", borderTop: "1px solid #e5e7eb", padding: "0.75rem 1.5rem max(0.75rem, env(safe-area-inset-bottom))", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 50 }}>
          <span style={{ fontSize: "0.875rem", color: "#374151" }}>
            {tpl.name || "គំរូធៀបអញ្ជើញ"}
          </span>
          <Link
            to={useTemplateLink}
            style={{ padding: "0.6rem 1.25rem", minHeight: "44px", display: "inline-flex", alignItems: "center", borderRadius: "9999px", background: "#6d28d9", color: "#fff", textDecoration: "none", fontWeight: "600", fontSize: "0.875rem" }}
          ><InvitationLabel value={"ប្រើគំរូនេះ"} /></Link>
        </div>
      )}
    </div>
  );
}

function DefaultDemoGift({ content }) {
  const demoGift = useWeddingDemoVariant();
  return demoGift && <DemoWeddingGift variant={demoGift} english={String(content.languageMode).toLowerCase() === 'en'} />;
}
