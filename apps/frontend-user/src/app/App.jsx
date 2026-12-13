import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import "@/shared/navigation/unsavedHistoryGuard";
import { BrowserRouter as Router } from "react-router-dom";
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
import { templateCatalogService } from "../features/templates/api/templateCatalogApi";
import { registerDynamicTemplates } from "../features/templates/data/templatesData";
import { useLanguageStore } from "../stores/useLanguageStore";

/**
 * App — root component.
 * No more Context providers needed — auth/theme are Zustand stores now.
 */
function App() {
  const lang = useLanguageStore(state => state.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (window.location.pathname === '/telegram') return;
    initTelegramWebApp();
    window.addEventListener(TELEGRAM_WEB_APP_READY_EVENT, initTelegramWebApp);
    const isEmbed = new URLSearchParams(window.location.search).has("embed");
    if (!isEmbed) {
      templateCatalogService.list()
        .then((items) => {
          if (Array.isArray(items) && items.length > 0) {
            const activeTemplates = items.filter((item) => String(item.status || "ACTIVE").toUpperCase() === "ACTIVE");
            registerDynamicTemplates(activeTemplates);
          }
        })
        .catch(() => {});
    }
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
