import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./app/App.jsx";

try {
  const isDark = localStorage.getItem("theme") === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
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
