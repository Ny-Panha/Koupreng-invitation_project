import { lazy, Suspense } from "react";
import { Link, useParams } from "react-router-dom";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { AdminSkeleton } from "../../shared/ui/AdminSkeleton";

const CreativeStudio = lazy(() => import("../../features/templates/creative/CreativeStudio"));

/**
 * Unified Template Studio entry point.
 * Creative Studio is the sole active template editor across both new and legacy-migrated templates.
 */
export default function AdminTemplateEditPage() {
  const { templateId } = useParams();
  const { lang } = useAdminLanguage();
  const loading = (
    <AdminSkeleton layout="studio" label={lang === "en" ? "Opening Creative Studio…" : "កំពុងបើកស្ទូឌីយ៉ូរចនា…"} />
  );

  if (templateId && !/^\d+$/.test(templateId)) {
    return (
      <div className="state state-error" role="alert">
        <p>{lang === "en" ? "Invalid template identifier" : "លេខសម្គាល់គំរូមិនត្រឹមត្រូវ"}</p>
        <Link className="btn btn-ghost btn-sm" to="/templates">
          {lang === "en" ? "Back to templates" : "ត្រឡប់ទៅគំរូ"}
        </Link>
      </div>
    );
  }

  return (
    <Suspense fallback={loading}>
      <CreativeStudio key={templateId || "new"} templateId={templateId} />
    </Suspense>
  );
}
