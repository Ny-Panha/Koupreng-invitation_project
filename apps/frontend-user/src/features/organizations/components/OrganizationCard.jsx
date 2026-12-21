import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, ShieldCheck, Users } from "lucide-react";

export default function OrganizationCard({ organization }) {
  const uiCopy = useUiCopy();
  const memberCount = organization.members?.length || 0;
  const status = organization.status || "ACTIVE";

  return (
    <article className="k-org-card-lux">
      <div className="k-org-card-top">
        <div className="k-org-icon-box">
          <Briefcase size={18} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <span className="k-org-badge-status">
          <ShieldCheck size={15} strokeWidth={1.75} aria-hidden="true" /> {uiCopy(({ ACTIVE: "កំពុងដំណើរការ", INACTIVE: "អសកម្ម" })[status] || "មិនស្គាល់", status)}
        </span>
      </div>

      <div className="k-org-card-content">
        <h3 className="k-org-card-title">{organization.name}</h3>
        {organization.slug && (
          <span className="k-org-card-slug">@{organization.slug}</span>
        )}
      </div>

      <div className="k-org-card-meta-row">
        <div className="k-org-stat-pill">
          <Users size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{memberCount} {uiCopy("សមាជិក", memberCount === 1 ? "Member" : "Members")}</span>
        </div>
      </div>

      <div className="k-org-card-footer-lux">
        <Link to={`/app/organizations/${organization.id}`} className="k-org-btn-enter">
          <span>{uiCopy("ចូលគ្រប់គ្រងកន្លែងធ្វើការ", "Open workspace")}</span>
          <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
