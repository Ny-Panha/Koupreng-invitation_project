import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./app/App.jsx";
import { applyAdminColorMode } from "./shared/theme/applyAdminColorMode";

function syncStandaloneAdminTheme() {
  try {
    const saved = localStorage.getItem("theme");
    const prefersDark = Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    const isDark = saved === "dark" || (saved === "system" && prefersDark);
    applyAdminColorMode(isDark ? "dark" : "light");
  } catch {
    // Ignore storage restrictions
  }
}

try {
  syncStandaloneAdminTheme();
  window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    try {
      if (localStorage.getItem("theme") === "system") {
        syncStandaloneAdminTheme();
      }
    } catch {
      // Ignore storage restrictions
    }
  });
  const density = localStorage.getItem("koupreng.admin.density");
  if (density === "compact" || density === "comfortable") {
    document.documentElement.dataset.density = density;
  }
} catch {
  // Ignore storage restrictions
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
