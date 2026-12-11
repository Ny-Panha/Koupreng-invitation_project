import { useLocation, useSearchParams } from "react-router-dom";
import { useLanguageStore } from "@/stores/useLanguageStore";
import TemplateDemoFeature from "./TemplateDemoFeature";

function safeReturnPath(candidate) {
  return typeof candidate === "string" && candidate.startsWith("/") && !candidate.startsWith("//")
    ? candidate
    : null;
}

// Use the same authoritative catalog lookup on a cold load as the public demo.
export default function HostTemplateDemoFeature() {
  const en = useLanguageStore(state => state.lang) === "en";
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const returnTo = safeReturnPath(searchParams.get("returnTo")) || safeReturnPath(location.state?.returnTo);
  const isEventSetup = returnTo === "/app/events/new";
  const backLink = isEventSetup ? "/app/events/new" : "/templates/browse";
  const backLabel = isEventSetup
    ? (en ? "Back to event setup" : "ត្រឡប់ទៅបង្កើតកម្មវិធី")
    : (en ? "Back to designs" : "ត្រឡប់ទៅបញ្ជីគំរូ");

  return (
    <TemplateDemoFeature
      backLink={backLink}
      backLabel={backLabel}
      primaryCtaLabel={en ? "Use this design" : "ប្រើគំរូនេះ"}
    />
  );
}
