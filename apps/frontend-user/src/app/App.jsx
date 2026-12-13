import { useEffect, useRef } from "react";
import { MotionConfig } from "framer-motion";
import "@/shared/navigation/unsavedHistoryGuard";
import { BrowserRouter as Router, useLocation } from "react-router-dom";
import AppRouter from "./router";
import ScrollToTop from "./ScrollToTop";
import { AuthProvider, QueryProvider, ThemeProvider } from "./providers";
import SupportWidget from "../shared/ui/SupportWidget";
import RouteFontLoader from "../shared/fonts/RouteFontLoader";
import ToastContainer from "../shared/ui/ToastContainer";
import FeedbackHost from "../shared/feedback/FeedbackHost";
import PwaStatusHost from "../shared/pwa/PwaStatusHost";
import EntitlementProvider from "../shared/access/EntitlementProvider";
import {
  initTelegramWebApp,
  TELEGRAM_WEB_APP_READY_EVENT,
} from "../shared/telegram/telegramWebApp";
import { isAuthScreen } from "../features/auth/model/authScreenPaths";
import { useLanguageStore } from "../stores/useLanguageStore";

function TemplateCatalogBootstrap() {
  const { pathname, search } = useLocation();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || isAuthScreen(pathname) || new URLSearchParams(search).has("embed")) return;
    started.current = true;

    void import("../features/templates/api/templateCatalogApi")
      .then(({ templateCatalogService }) => templateCatalogService.list())
      .then(async (items) => {
        const active = items.filter((item) => String(item.status || "ACTIVE").toUpperCase() === "ACTIVE");
        if (!active.length) return;
        const { registerDynamicTemplates } = await import("../features/templates/data/templatesData");
        registerDynamicTemplates(active);
      })
      .catch(() => { started.current = false; });
  }, [pathname, search]);

  return null;
}

function App() {
  const lang = useLanguageStore(state => state.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (window.location.pathname === '/telegram') return;
    initTelegramWebApp();
    window.addEventListener(TELEGRAM_WEB_APP_READY_EVENT, initTelegramWebApp);
    return () => window.removeEventListener(TELEGRAM_WEB_APP_READY_EVENT, initTelegramWebApp);
  }, []);
  if (window.location.pathname === '/telegram') return <Router><AppRouter /></Router>;
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <QueryProvider>
          <ThemeProvider>
            <Router>
              <EntitlementProvider>
              <TemplateCatalogBootstrap />
              <RouteFontLoader />
              <ScrollToTop />
              <div className="app-container">
                <AppRouter />
              </div>
              <ToastContainer />
              <FeedbackHost />
              <PwaStatusHost />
              <SupportWidget />
              </EntitlementProvider>
            </Router>
          </ThemeProvider>
        </QueryProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
