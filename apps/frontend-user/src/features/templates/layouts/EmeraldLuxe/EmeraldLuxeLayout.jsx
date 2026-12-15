import DemoWeddingGift from '../../shared/v10/DemoWeddingGift';
import { useWeddingDemoVariant } from '../../shared/v10/weddingDemoContext';
import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import InvitationLabel from '@/features/templates/shared/InvitationLabel';
import { useCinematicOpening } from "../../shared/Openings/cinematicOpeningContext";
import SaveTheDate from '../../shared/SaveTheDate';
import KhmerLunarDate from '../../shared/KhmerLunarDate';
import AuthoredClosing from '../../shared/AuthoredClosing';
import {
  MandatoryClosingSection,
  TemplateMemoriesSection,
  TemplateWishesSection,
} from '../../shared/v10';
import { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Music,
  VolumeX,
  Lock,
  Gift,
  QrCode,
  Copy,
  Check,
} from "lucide-react";
import defaultMusicUrl from "@/assets/music/Instrumental Wedding Music (VioSounds Cover).m4a";
import { normalizeTemplateViewModel } from "../../model/templateModel";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { normalizeDressColors } from "../../experience/config/templateExperienceContent";
import VelvetCurtainOpening from "./components/VelvetCurtainOpening";
import TemplateOpeningGate from "../../experience/components/sections/TemplateOpeningGate";
import Card3DFlip from "./components/Card3DFlip";
import GalleryGrid from "../../shared/Gallery/GalleryGrid";
import InvitationMenuSection from "../../shared/menu/InvitationMenuSection";
import RsvpContainer from "../../shared/RSVP/RsvpContainer";
import { safeImageUrl } from "../../shared/invitationFeatures";
import { isTrustedPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import "../../experience/template-experience.css";
import "./emerald-luxe.css";

export default function EmeraldLuxeLayout({
  tpl: tplProp,
  content: contentProp,
  preview = false,
  previewStartClosed = false,
  previewChannel,
  showBack = true,
  backTo = "/templates",
  backLabel = "ត្រឡប់ទៅគំរូទាំងអស់",
  useTemplateLink,
  children,
}) {
  const [liveData, setLiveData] = useState(null);
  const tpl = useMemo(() => {
    return normalizeTemplateViewModel(tplProp, { ...contentProp, ...liveData });
  }, [tplProp, contentProp, liveData]);

  const groom = tpl.groom || "";
  const bride = tpl.bride || "";
  const musicUrl = tpl.music || defaultMusicUrl;

  // Gate curtain state - open by default in preview unless previewStartClosed is requested
  const [opened, setOpened] = useState(preview && !previewStartClosed ? true : false);
  const [isFlipped, setIsFlipped] = useState(false);

  // Audio & Copy State
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState("");
  const mainRef = useRef(null);
  useEffect(() => {
    if (opened) mainRef.current?.focus({ preventScroll: true });
  }, [opened]);

  const handleCopyAccount = async (accountNum, key) => {
    if (!accountNum) return;
    try {
      await navigator.clipboard?.writeText(String(accountNum));
      setCopiedAccount(key);
      window.setTimeout(() => setCopiedAccount(""), 2000);
    } catch {
      setCopiedAccount("");
    }
  };

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const reduced = usePrefersReducedMotion();
  const startCinematic = useCinematicOpening();
  const handleOpenCurtain = (skip = false) => {
    setOpened(true);
    if (skip || reduced) return;
    const playMusic = () => {
    if (audioRef.current) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    };
    if (!startCinematic(playMusic, 1300)) playMusic();
  };

  const gateStyle = tpl.gateStyle || tpl.openingStyle || tpl.design?.openingStyle || "curtain";
  const isCustomGate = Boolean(gateStyle && gateStyle !== "curtain" && gateStyle !== "CURTAIN");

  // Sync postMessage with Admin Studio
  useEffect(() => {
    const channel = previewChannel || readEmbeddedPreviewChannel();
    if (!channel) return undefined;
    const handleMessage = (e) => {
      if (!isTrustedPreviewMessage(e, channel)) return;
      if (e.data?.type === "TOGGLE_GATE") {
        const shouldOpen = Boolean(e.data.open ?? e.data.isOpen);
        setOpened(shouldOpen);
      }
      if (e.data?.type === "LIVE_PREVIEW_SYNC" && e.data.data) {
        setLiveData(e.data.data);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [previewChannel]);

  const demoGift = useWeddingDemoVariant();
  const isEnabled = (key) => tpl.enabledSections?.[key] !== false;
  const rawColors = Array.isArray(tpl.dressCode?.colors)
    ? tpl.dressCode.colors
    : (Array.isArray(tpl.dressCode) ? tpl.dressCode : (tpl.dressColors || []));
  const dressColors = rawColors.length > 0 ? normalizeDressColors(rawColors) : [
    { hex: "#0F4C3A", name: "បៃតងចាស់" },
    { hex: "#2D8A6E", name: "បៃតងមរកត" },
    { hex: "#D4AF37", name: "មាស" },
    { hex: "#FFFDF7", name: "ស" },
  ];
  const faqList = Array.isArray(tpl.faq) && tpl.faq.length > 0 ? tpl.faq : [
    { id: "f1", q: "តើមានចំណតរថយន្តដែរឬទេ?", a: "បាទ/ចាស មានចំណតរថយន្តធំទូលាយដោយឥតគិតថ្លៃសម្រាប់ភ្ញៀវកិត្តិយសទាំងអស់។" },
    { id: "f2", q: "តើអាចនាំកុមារតូចៗមកបានទេ?", a: "យើងខ្ញុំស្វាគមន៍វត្តមានកុមារតូចៗទាំងអស់ក្នុងពិធីមង្គលការ។" },
    { id: "f3", q: "តើកម្មវិធីចាប់ផ្ដើម និងបញ្ចប់នៅម៉ោងប៉ុន្មាន?", a: "កម្មវិធីទទួលភ្ញៀវចាប់ផ្ដើមពីម៉ោង ០៥:០០ ល្ងាច តទៅ។" },
  ];

  return (
    <div
      className={`el-container${tpl.cardMotion ? ` tx-motion--${String(tpl.cardMotion).toLowerCase().replace(/_/g, "-")}` : ""}`}
      style={{
        "--el-bg-deep": tpl.backgroundColor || "#061510",
        "--el-gold-primary": tpl.secondaryColor || "#d4af37",
        fontFamily: tpl.fontKhmer ? `${tpl.fontKhmer}, "Kantumruy Pro", system-ui, sans-serif` : undefined,
      }}
    >
      <audio ref={audioRef} src={safeIntroMedia(musicUrl) || undefined} loop preload="none" />

      {/* Floating Audio Button */}
      <button
        type="button"
        onClick={toggleMusic}
        style={{
          position: "fixed",
          bottom: "calc(84px + env(safe-area-inset-bottom))",
          right: "20px",
          zIndex: 90,
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          background: "#061510",
          color: "var(--el-gold-primary)",
          border: "1px solid var(--el-gold-primary)",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
        aria-label={isPlaying ? "បិទភ្លេង / Pause audio" : "ចាក់ភ្លេង / Play audio"}
        aria-pressed={isPlaying}
      >
        {isPlaying ? <Music className={reduced ? "w-5 h-5" : "w-5 h-5 animate-spin"} aria-hidden="true" /> : <VolumeX className="w-5 h-5" aria-hidden="true" />}
      </button>

      {/* Dynamic Animated Gate Overlay */}
      {isCustomGate && !opened && (
        <div
          className="tx-root tx-root--preview"
          style={{
            position: preview ? "absolute" : "fixed",
            inset: 0,
            zIndex: 300,
            overflow: "hidden",
            backgroundColor: "#061510",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TemplateOpeningGate
            content={{
              ...tpl,
              groom,
              bride,
              dateText: tpl.dateText,
              design: {
                ...tpl.design,
                openingStyle: gateStyle,
                primaryColor: tpl.primaryColor || "#0F4C3A",
                secondaryColor: tpl.secondaryColor || "#D4AF37",
              },
            }}
            lockDocumentScroll={false}
            onOpen={handleOpenCurtain}
            state={opened ? "opened" : "closed"}
          />
        </div>
      )}

      {/* Velvet Theatre Curtain Opening Gate (when curtain is selected) */}
      {!isCustomGate && (
        <VelvetCurtainOpening
          opened={opened}
          onOpenCurtain={() => handleOpenCurtain(false)}
          onSkip={() => handleOpenCurtain(true)}
          groom={groom}
          bride={bride}
          content={tpl}
        />
      )}

      {/* Top Bar for Back / Replay */}
      <main ref={mainRef} tabIndex={-1} inert={!opened} aria-hidden={!opened}>
      <div style={{ maxWidth: "600px", margin: "1rem auto 0", padding: "0 1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
        {showBack && (
          <Link to={backTo} style={{ color: "var(--el-gold-primary)", textDecoration: "none", fontSize: "0.85rem", minHeight: "44px", display: "inline-flex", alignItems: "center" }}>
            ← {backLabel}
          </Link>
        )}
        {preview && (
          <button
            type="button"
            onClick={() => setOpened((prev) => !prev)}
            style={{
              background: "rgba(212, 175, 55, 0.15)",
              border: "1px solid var(--el-gold-primary)",
              color: "var(--el-gold-light)",
              padding: "0.5rem 0.9rem",
              minHeight: "44px",
              borderRadius: "6px",
              fontSize: "0.8rem",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              marginLeft: "auto",
            }}
          >
            {opened ? <Lock className="w-4 h-4" aria-hidden="true" /> : <Sparkles className="w-4 h-4" aria-hidden="true" />}
            <span>{opened ? "បិទវាំងននមើល (Close)" : "បើកវាំងននមើល (Open)"}</span>
          </button>
        )}
      </div>

      {/* 3D Flip Invitation Card */}
      <Card3DFlip
        isFlipped={isFlipped}
        setIsFlipped={setIsFlipped}
        tpl={tpl}
      />
      {opened && <section className="el-section"><KhmerLunarDate content={tpl} /></section>}
      <AuthoredClosing content={tpl} />

      {/* Dress Code Section */}
      {isEnabled("dressCode") && dressColors.length > 0 && (
        <section style={{ maxWidth: "560px", margin: "2.5rem auto 0", padding: "0 1.5rem", textAlign: "center" }}>
          <div style={{ background: "rgba(13, 38, 30, 0.75)", border: "1px solid var(--el-border-gold)", borderRadius: "16px", padding: "1.5rem", backdropFilter: "blur(10px)" }}>
            <h3 style={{ fontFamily: "Cinzel, serif", color: "var(--el-gold-light)", fontSize: "1.1rem", margin: "0 0 0.5rem" }}>
              {tpl.dressCode?.name || "DRESS CODE PALETTE"}
            </h3>
            <p style={{ fontSize: "0.8rem", color: "var(--el-text-muted)", margin: "0 0 1rem" }}>
              ពណ៌សម្លៀកបំពាក់ភ្ញៀវកិត្តិយស
            </p>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
              {dressColors.map((c, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                  <span
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      backgroundColor: typeof c === "string" ? c : (c.hex || c.color || "#0F4C3A"),
                      border: "2px solid rgba(212, 175, 55, 0.6)",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                    }}
                  />
                  <span style={{ fontSize: "0.75rem", color: "var(--el-gold-light)" }}>{typeof c === "string" ? c : (c.name || c.hex)}</span>
                </div>
              ))}
            </div>
            {tpl.dressCode?.description && (
              <p style={{ fontSize: "0.8rem", color: "var(--el-text-muted)", marginTop: "0.75rem" }}>
                {tpl.dressCode.description}
              </p>
            )}
          </div>
        </section>
      )}

      {isEnabled("countdown") && <section className="el-section"><SaveTheDate content={tpl} showLunarDate={false} /></section>}
      {/* Photo Gallery Grid */}
      {isEnabled("gallery") && tpl.gallery && tpl.gallery.length > 0 && (
        <section style={{ maxWidth: "560px", margin: "3rem auto 0", padding: "0 1.5rem" }}>
          <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <h3 style={{ fontFamily: "Cinzel, serif", color: "var(--el-gold-light)", fontSize: "1.25rem", margin: 0 }}>
              WEDDING GALLERY
            </h3>
            <p style={{ fontSize: "0.8rem", color: "var(--el-text-muted)", margin: "4px 0 0" }}>
              កម្រងរូបភាពអនុស្សាវរីយ៍
            </p>
          </div>
          <GalleryGrid images={tpl.gallery} />
        </section>
      )}

      {/* Gift / KHQR Section */}


      {/* FAQ Section */}
      {isEnabled("faq") && faqList.length > 0 && (
        <section style={{ maxWidth: "560px", margin: "3rem auto 0", padding: "0 1.5rem" }}>
          <div style={{ background: "rgba(13, 38, 30, 0.75)", border: "1px solid var(--el-border-gold)", borderRadius: "16px", padding: "1.5rem", backdropFilter: "blur(10px)" }}>
            <h3 style={{ fontFamily: "Cinzel, serif", color: "var(--el-gold-light)", fontSize: "1.1rem", margin: "0 0 0.5rem", textAlign: "center" }}>
              FREQUENTLY ASKED QUESTIONS
            </h3>
            <p style={{ fontSize: "0.8rem", color: "var(--el-text-muted)", margin: "0 0 1rem", textAlign: "center" }}><InvitationLabel value={"សំណួរដែលសួរញឹកញាប់"} /></p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {faqList.map((item) => (
                <details
                  key={item.id || item.q}
                  style={{
                    background: "rgba(6, 21, 16, 0.6)",
                    border: "1px solid rgba(212, 175, 55, 0.2)",
                    borderRadius: "10px",
                    padding: "0.5rem 1rem",
                    color: "var(--el-gold-light)",
                    fontSize: "0.85rem",
                  }}
                >
                  <summary style={{ cursor: "pointer", fontWeight: "600", minHeight: "44px", display: "flex", alignItems: "center" }}>{item.q}</summary>
                  <p style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--el-text-muted)", borderTop: "1px solid rgba(212,175,55,0.15)", paddingTop: "0.5rem" }}>
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Menu immediately above RSVP */}
      {isEnabled("rsvp") && (
        <InvitationMenuSection
          content={tpl}
          english={String(tpl.languageMode).toLowerCase() === "en"}
          theme="dark"
        />
      )}

      {/* RSVP Section */}
      {isEnabled("rsvp") && (
        <div style={{ maxWidth: "560px", margin: "3rem auto 5rem", padding: "0 1.5rem" }}>
          <div style={{ background: "rgba(13, 38, 30, 0.75)", border: "1px solid var(--el-border-gold)", borderRadius: "16px", padding: "2rem", backdropFilter: "blur(10px)" }}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <Sparkles className="w-6 h-6 mx-auto mb-2 text-amber-300" />
              <h3 style={{ fontFamily: "Cinzel, serif", fontSize: "1.25rem", color: "var(--el-gold-light)", margin: 0 }}>
                RSVP CONFIRMATION
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--el-text-muted)", margin: "4px 0 0" }}>
                សូមបញ្ជាក់ការចូលរួមពិធីមង្គលការ
              </p>
            </div>
            <RsvpContainer children={children} />
          </div>
        </div>
      )}

      <div style={{ maxWidth: "680px", margin: "0 auto", padding: "0 1.25rem" }}>
        <TemplateMemoriesSection
          content={tpl}
          english={String(tpl.languageMode).toLowerCase() === "en"}
          theme="dark"
          variant="emerald"
        />
      {isEnabled("gift") && demoGift && !tpl.hasHostContent ? <DemoWeddingGift variant={demoGift} english={String(tpl.languageMode).toLowerCase() === "en"} /> : isEnabled("gift") && (tpl.bankAccount?.accountNumber || tpl.bankAccount?.qrUrl || (Array.isArray(tpl.gift) && tpl.gift.length > 0)) && (
        <section style={{ maxWidth: "560px", margin: "3rem auto 0", padding: "0 1.5rem", textAlign: "center" }}>
          <div style={{ background: "rgba(13, 38, 30, 0.78)", border: "1px solid var(--el-border-gold)", borderRadius: "16px", padding: "1.5rem", backdropFilter: "blur(10px)" }}>
            <Gift className="w-6 h-6 mx-auto mb-2 text-amber-300" aria-hidden="true" />
            <h3 style={{ fontFamily: "Cinzel, serif", color: "var(--el-gold-light)", fontSize: "1.15rem", margin: "0 0 0.35rem" }}>
              {tpl.bankAccount?.bank || tpl.gift?.[0]?.bank || "WEDDING GIFT & KHQR"}
            </h3>
            <p style={{ fontSize: "0.82rem", color: "var(--el-text-muted)", margin: "0 0 1rem" }}>
              <InvitationLabel value={"វត្តមានដ៏ថ្លៃថ្លារបស់លោកអ្នក គឺជាកាដូដ៏មានតម្លៃបំផុត"} />
            </p>
            <div style={{ background: "#fdfbf7", color: "#1c1917", padding: "1rem", borderRadius: "12px", display: "inline-block" }}>
              {safeImageUrl(tpl.bankAccount?.qrUrl) ? (
                <img src={safeImageUrl(tpl.bankAccount.qrUrl)} alt="KHQR" className="w-36 h-36 mx-auto object-contain rounded-lg" />
              ) : (
                <QrCode className="w-32 h-32 mx-auto text-stone-800" aria-hidden="true" />
              )}
              {(tpl.bankAccount?.accountNumber || tpl.gift?.[0]?.account) && (
                <p style={{ fontSize: "0.9rem", fontWeight: "700", marginTop: "0.5rem" }}>
                  {tpl.bankAccount?.accountNumber || tpl.gift?.[0]?.account}
                </p>
              )}
            </div>
            {(tpl.bankAccount?.accountNumber || tpl.gift?.[0]?.account) && (
              <div style={{ marginTop: "0.85rem" }}>
                <button
                  type="button"
                  onClick={() => handleCopyAccount(tpl.bankAccount?.accountNumber || tpl.gift?.[0]?.account, "el-gift")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    minHeight: "44px",
                    padding: "0.5rem 1.1rem",
                    borderRadius: "999px",
                    border: "1px solid var(--el-gold-primary)",
                    background: "rgba(212, 175, 55, 0.14)",
                    color: "var(--el-gold-light)",
                    fontSize: "0.85rem",
                    cursor: "pointer",
                  }}
                >
                  {copiedAccount === "el-gift" ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  <InvitationLabel value={copiedAccount === "el-gift" ? "បានចម្លងលេខគណនី" : "ចម្លងលេខគណនី"} />
                </button>
              </div>
            )}
          </div>
        </section>
      )}
        <TemplateWishesSection
          content={tpl}
          english={String(tpl.languageMode).toLowerCase() === "en"}
          theme="dark"
          variant="emerald"
        />
      </div>

      {/* Mandatory Final Closing */}
      <MandatoryClosingSection
        content={tpl}
        english={String(tpl.languageMode).toLowerCase() === "en"}
        theme="dark"
        variant="emerald"
      />
      {!preview && useTemplateLink && (
        <div className="el-sticky-bar" style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#061510", borderTop: "1px solid var(--el-border-gold)", padding: "0.75rem 1.5rem calc(0.75rem + env(safe-area-inset-bottom))", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", zIndex: 80 }}>
          <span style={{ fontSize: "0.85rem", color: "var(--el-gold-primary)", fontFamily: "Cinzel, serif" }}>
            Emerald Luxe • 3D Double Card
          </span>
          <Link
            to={useTemplateLink}
            style={{ background: "linear-gradient(135deg, var(--el-gold-primary), #997320)", color: "#061510", padding: "0.5rem 1.25rem", minHeight: "44px", display: "inline-flex", alignItems: "center", borderRadius: "9999px", textDecoration: "none", fontWeight: "700", fontSize: "0.85rem" }}
          ><InvitationLabel value={"ប្រើគំរូនេះ"} /></Link>
        </div>
      )}
      </main>
    </div>
  );
}
