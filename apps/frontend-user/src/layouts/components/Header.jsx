import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguageStore } from "../../stores/useLanguageStore";
import "./MarketingChrome.css";
import DisplayPreferences from '@/shared/preferences/DisplayPreferences';
import BrandLogo from '@/shared/branding/BrandLogo';
import { Magnet } from '@/shared/ui/vendor';

function LanguageSwitch({ lang, setLang, copy, pillId }) {
  const reduced = useReducedMotion();
  return (
    <div className="kp-language" role="group" aria-label={copy("ជ្រើសរើសភាសា", "Choose language")}>
      {[["km", "ខ្មែរ"], ["en", "EN"]].map(([code, label], index) => {
        const active = lang === code;
        return (
          <span key={code} className="kp-language-slot">
            {index > 0 && <span className="kp-language-sep" aria-hidden="true">/</span>}
            <button type="button" lang={code} aria-pressed={active} onClick={() => setLang(code)}>
              {active && (
                reduced ? (
                  <span className="kp-language-pill" aria-hidden="true" />
                ) : (
                  <motion.span
                    layoutId={pillId}
                    className="kp-language-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                  />
                )
              )}
              <span className="kp-language-label">{label}</span>
            </button>
          </span>
        );
      })}
    </div>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef(null);
  const menuTriggerRef = useRef(null);
  const { isAuthenticated, logout } = useAuth();
  const { lang, setLang } = useLanguageStore();
  const location = useLocation();
  const navigate = useNavigate();
  const copy = (km, en) => lang === "en" ? en : km;
  const items = [["/", copy("ទំព័រដើម", "Home")], ["/templates", copy("គំរូសន្លឹកការ", "Templates")], ["/pricing", copy("កញ្ចប់ និងសិទ្ធិ", "Packages & access")], ["/contact", copy("ទំនាក់ទំនង", "Contact")]];
  const active = (path) => path === "/" ? location.pathname === "/" : location.pathname === path || location.pathname.startsWith(path + "/");
  const closeMenu = (restoreFocus = false) => {
    dialog.current?.close();
    if (restoreFocus) {
      requestAnimationFrame(() => menuTriggerRef.current?.focus({ preventScroll: true }));
    }
  };
  const containMenuFocus = (event) => {
    if (event.key !== "Tab" || !dialog.current) return;
    const controls = [...dialog.current.querySelectorAll('a[href], button:not([disabled])')].filter((node) => node.getClientRects().length);
    if (!controls.length) return;
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus();
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { dialog.current?.close(); }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 1101px)");
    const onResize = () => { if (desktop.matches) dialog.current?.close(); };
    desktop.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", onResize);
    };
  }, [menuOpen]);

  const reduced = useReducedMotion();
  const desktopLanguageControl = <LanguageSwitch lang={lang} setLang={setLang} copy={copy} pillId="kp-lang-pill-desktop" />;
  const mobileLanguageControl = <LanguageSwitch lang={lang} setLang={setLang} copy={copy} pillId="kp-lang-pill-mobile" />;
  const account = isAuthenticated ? (
    <><button type="button" className="kp-nav-link" onClick={() => { closeMenu(false); logout(); navigate("/"); }}>{copy("ចាកចេញ", "Log out")}</button><Magnet strength={0.16} maxOffset={5}><Link to="/dashboard" className="kp-nav-cta" onClick={() => closeMenu(false)}>{copy("ផ្ទាំងគ្រប់គ្រង", "Dashboard")}<ArrowUpRight size={16} aria-hidden="true" /></Link></Magnet></>
  ) : (
    <><Link to="/login" className="kp-nav-link" onClick={() => closeMenu(false)}>{copy("ចូលគណនី", "Log in")}</Link><Magnet strength={0.16} maxOffset={5}><Link to="/app/events/new" className="kp-nav-cta" onClick={() => closeMenu(false)}>{copy("បង្កើតសន្លឹកការ", "Create invitation")}<ArrowUpRight size={16} aria-hidden="true" /></Link></Magnet></>
  );

  return (
    <>
      <header className={`kp-header${scrolled ? " kp-header--scrolled" : ""}`}>
        <div className="kp-header-inner">
          <Link to="/" className="kp-brand" aria-label={copy("គូព្រេង · ទំព័រដើម", "Koupreng · Home")}>
            <BrandLogo priority decorative />
          </Link>
          <nav className="kp-desktop-nav" aria-label={copy("ម៉ឺនុយចម្បង", "Main navigation")}>
            {items.map(([path, label]) => {
              const isCurrent = active(path);
              return (
                <Link key={path} to={path} className="kp-nav-link" aria-current={isCurrent ? "page" : undefined}>
                  <span className="kp-nav-link-text">{label}</span>
                  {isCurrent && (
                    reduced ? (
                      <span className="kp-nav-underline" aria-hidden="true" />
                    ) : (
                      <motion.span
                        layoutId="kp-nav-underline"
                        className="kp-nav-underline"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                      />
                    )
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="kp-desktop-actions">{desktopLanguageControl}<DisplayPreferences language={false}/>{account}</div>
          <div className="kp-mobile-preferences"><DisplayPreferences compact /></div>
          <button ref={menuTriggerRef} className="kp-menu-trigger" type="button" aria-label={copy("បើកម៉ឺនុយ", "Open navigation menu")} aria-expanded={menuOpen} aria-controls="public-mobile-navigation" onClick={event => { event.currentTarget.focus(); dialog.current.showModal(); setMenuOpen(true); }}><Menu size={22} aria-hidden="true" /></button>
        </div>
      </header>
      {/* Native modality, Escape and focus return; explicit Tab wrap stays inside. */}
      <dialog ref={dialog} id="public-mobile-navigation" className="kp-mobile-dialog" aria-labelledby="kp-menu-title" onKeyDown={containMenuFocus} onCancel={(event) => { event.preventDefault(); closeMenu(true); }} onClose={() => setMenuOpen(false)} onClick={(event) => { if (event.target === dialog.current) closeMenu(true); }}>
        <div className="kp-mobile-inner">
          <div className="kp-mobile-head"><h2 id="kp-menu-title" aria-label={copy("ម៉ឺនុយ", "Navigation")}><BrandLogo variant="compact" decorative /></h2><button type="button" className="kp-menu-close" aria-label={copy("បិទម៉ឺនុយ", "Close navigation menu")} onClick={() => closeMenu(true)} autoFocus><X aria-hidden="true" /></button></div>
          <nav aria-label={copy("ម៉ឺនុយទូរស័ព្ទ", "Mobile navigation")}>{items.map(([path, label]) => <Link key={path} to={path} aria-current={active(path) ? "page" : undefined} onClick={() => closeMenu(false)}>{label}<ArrowUpRight size={20} aria-hidden="true" /></Link>)}</nav>
          <div className="kp-mobile-controls-row">{mobileLanguageControl}<DisplayPreferences language={false} compact /></div><div className="kp-mobile-account">{account}</div>
        </div>
      </dialog>
    </>
  );
}
