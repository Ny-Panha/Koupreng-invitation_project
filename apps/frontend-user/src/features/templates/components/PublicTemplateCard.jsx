import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Play, Sparkles } from "lucide-react";
import { SpotlightCard } from "@/shared/ui/vendor";
import { templateUsePath, templatePriceLabel } from "../model/templateIdentity";
import TemplateFirstPageStage from "./TemplateFirstPageStage";

const EVENT_LABELS = {
  WEDDING: ["អាពាហ៍ពិពាហ៍", "Wedding"],
  HOUSEWARMING: ["ឡើងផ្ទះថ្មី", "Housewarming"],
  ENGAGEMENT: ["ភ្ជាប់ពាក្យ", "Engagement"],
  BIRTHDAY: ["ខួបកំណើត", "Birthday"],
  ANNIVERSARY: ["ខួបអនុស្សាវរីយ៍", "Anniversary"],
  CORPORATE: ["កម្មវិធីក្រុមហ៊ុន", "Corporate"],
  OTHER: ["ផ្សេងៗ", "Other"],
};

function resolveCardEventLabel(template, lang) {
  const supported = Array.isArray(template?.supportedEventTypes)
    ? template.supportedEventTypes.map((item) => String(item).toUpperCase())
    : [];
  if (!supported.length) return "";
  if (supported.length >= 5) return lang === "en" ? "All Events" : "គ្រប់កម្មវិធី";
  return supported
    .slice(0, 2)
    .map((key) => EVENT_LABELS[key]?.[lang === "en" ? 1 : 0] || key)
    .join(" · ");
}

export default function PublicTemplateCard({
  template,
  lang,
  isAuthenticated,
  categoryLabel,
  priority = false,
  compact = false,
  interactive = false,
  onQuickPreview,
}) {
  const copy = (km, en) => (lang === "en" ? en : km);
  const demo = `/templates/${encodeURIComponent(template.identity)}`;
  const price = templatePriceLabel(template, lang);
  const accessText = !template.live
    ? copy("គំរូបង្ហាញ · សម្រាប់មើលជាមុនប៉ុណ្ណោះ", "Demo design · Preview only")
    : template.isPremium
      ? `${copy("ប្រណីត", "Premium")} · ${price || copy("រួមបញ្ចូលក្នុងកញ្ចប់ប្រណីត", "Included with Premium access")}`
      : copy("គំរូឥតគិតថ្លៃ", "Free design");

  const badgeClass = !template.live ? "demo" : template.isPremium ? "premium" : "free";
  const badgeLabel = !template.live
    ? copy("គំរូបង្ហាញ", "Demo")
    : template.isPremium
      ? copy("ប្រណីត", "Premium")
      : copy("ឥតគិតថ្លៃ", "Free");
  const eventTag = resolveCardEventLabel(template, lang);

  return (
    <SpotlightCard as="article" className="kp-design-card tp-card" data-template={template.identity}>
      <div className="kp-design-media-wrap">
        <Link
          to={demo}
          className="kp-design-media"
          aria-label={`${copy("មើលគំរូ", "Preview design")} ${template.name}`}
        >
          <div className="kp-design-mat">
            <TemplateFirstPageStage
              template={template}
              lang={lang}
              compact={compact}
              priority={priority}
              interactive={interactive}
              framed={false}
              label={`${template.name} — ${copy("ទំព័រដំបូងនៃធៀបអញ្ជើញ", "Invitation first page")}`}
            />
            <span className="kp-design-preview" aria-hidden="true">
              <span className="kp-design-preview-label">
                <Eye size={14} aria-hidden="true" />
                <span>{copy("មើលគំរូ", "Preview design")}</span>
              </span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </div>
        </Link>
      </div>
      <div className="kp-design-body">
        <div className="kp-design-meta-row">
          <p className="kp-design-category">{categoryLabel}</p>
          <div className="kp-design-tags">
            {eventTag && <span className="tp-card-event-tag">{eventTag}</span>}
            {template.languageMode && (
              <span className="tp-card-lang-tag">
                {template.languageMode === "BOTH" ? "KM + EN" : template.languageMode}
              </span>
            )}
            <span className={`tp-card-badge tp-card-badge--${badgeClass}`}>
              {template.isPremium && <Sparkles size={11} aria-hidden="true" />}
              <span>{badgeLabel}</span>
            </span>
          </div>
        </div>
        <h3>{template.name}</h3>
        <p className="kp-design-description">{template.description}</p>
        <p className="kp-design-access">{accessText}</p>
        <div className="kp-design-actions">
          {template.live && (
            <Link to={templateUsePath(template.identity, isAuthenticated)} className="kp-action-use">
              <span>{copy("ប្រើគំរូនេះ", "Use design")}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
          {onQuickPreview ? (
            <button
              type="button"
              className="kp-action-preview"
              onClick={() => onQuickPreview(template)}
              aria-label={`${copy("មើលរហ័ស", "Quick preview")} ${template.name}`}
            >
              <Play size={13} aria-hidden="true" />
              <span>{copy("មើលរហ័ស", "Quick preview")}</span>
            </button>
          ) : (
            <Link to={demo} className="kp-action-preview">
              <Eye size={14} aria-hidden="true" />
              <span>{copy("មើលគំរូ", "Preview")}</span>
            </Link>
          )}
          {onQuickPreview && (
            <Link
              to={demo}
              className="kp-action-demo-link"
              aria-label={`${copy("បើកគំរូពេញលេញ", "Full demo")} ${template.name}`}
            >
              <Eye size={14} aria-hidden="true" />
              <span>{copy("ពេញលេញ", "Full demo")}</span>
            </Link>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
