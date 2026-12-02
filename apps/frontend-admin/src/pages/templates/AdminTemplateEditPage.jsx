import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { adminService } from "../../shared/api/adminService";

const AdminTemplateEditFeature = lazy(() => import("../../features/templates/AdminTemplateEditFeature"));
const CreativeStudio = lazy(() => import("../../features/templates/creative/CreativeStudio"));

export default function AdminTemplateEditPage() {
  const { templateId } = useParams();
  const [query] = useSearchParams();
  const { lang } = useAdminLanguage();
  const [item, setItem] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!templateId) return;
    let current = true;
    adminService.template(templateId).then(result => {
      if (current) setItem({ id: templateId, data: result?.data ?? result });
    }).catch(() => { if (current) setItem({ id: templateId, error: true }); });
    return () => { current = false; };
  }, [templateId, retry]);
  const loading = <p role="status" className="p-6">{lang === "en" ? "Loading template…" : "កំពុងផ្ទុកគំរូ…"}</p>;
  if (templateId && item?.id !== templateId) return loading;
  if (templateId && item?.error) return <section className="p-6">
    <p role="alert">{lang === "en" ? "Could not open the template." : "មិនអាចបើកគំរូ។"}</p>
    <button type="button" className="mr-4 underline" onClick={() => { setItem(null); setRetry(value => value + 1); }}>{lang === "en" ? "Retry" : "សាកម្តងទៀត"}</button>
    <Link to="/templates">{lang === "en" ? "Templates" : "គំរូ"}</Link>
  </section>;
  const creative = templateId ? item?.data?.creative : query.get("editor") !== "legacy";
  return <Suspense fallback={loading}>{creative ? <CreativeStudio key={templateId || "new"} templateId={templateId} /> : <AdminTemplateEditFeature />}</Suspense>;
}
