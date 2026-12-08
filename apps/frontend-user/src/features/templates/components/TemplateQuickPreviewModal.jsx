import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Eye, Smartphone, Tablet } from "lucide-react";
import Modal from "@/shared/ui/Modal";
import { templateUsePath, templatePriceLabel } from "../model/templateIdentity";
import TemplateFirstPageStage from "./TemplateFirstPageStage";
import "./TemplateQuickPreviewModal.css";

export default function TemplateQuickPreviewModal({ template, lang, isAuthenticated, onClose }) {
  const [device, setDevice] = useState("phone");
  if (!template) return null;

  const copy = (km, en) => (lang === "en" ? en : km);
  const identity = template.identity || template.code || template.slug || template.id;
  const demoUrl = `/templates/${encodeURIComponent(identity)}`;
  const useUrl = templateUsePath(identity, isAuthenticated);
  const price = templatePriceLabel(template, lang);
  const tierLabel = !template.live
    ? copy("គំរូបង្ហាញ · សម្រាប់មើលជាមុនប៉ុណ្ណោះ", "Demo design · Preview only")
    : template.isPremium
      ? `${copy("ប្រណីត", "Premium")} · ${price || copy("រួមបញ្ចូលក្នុងកញ្ចប់ Premium", "Included with Premium access")}`
      : copy("គំរូឥតគិតថ្លៃ", "Free design");

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="xl"
      className="tp-quick-preview-modal"
      title={template.name}
      subtitle={tierLabel}
      closeLabel={copy("បិទការមើលរហ័ស", "Close quick preview")}
      footer={
        <div className="tp-quick-preview-footer">
          <div className="tp-quick-preview-meta">
            <span className="tp-quick-preview-note">
              {copy("នេះជាការសាកមើលទំព័រដំបូង — ចុចបើកគំរូពេញលេញ ដើម្បីមើលគ្រប់ទំព័រ និងចលនាបើកធៀប។", "Live first-page preview — open the full demo for every section and animation.")}
            </span>
          </div>
          <div className="tp-quick-preview-actions">
            <Link to={demoUrl} className="kp-button kp-button--outline" onClick={onClose}>
              <Eye size={16} aria-hidden="true" />
              <span>{copy("បើកគំរូពេញលេញ", "Open full demo")}</span>
            </Link>
            {template.live && (
              <Link to={useUrl} className="kp-button" onClick={onClose}>
                <span>{copy("ប្រើគំរូនេះ", "Use design")}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      }
    >
      <div className="tp-quick-preview-body">
        <div className="tp-quick-preview-toolbar">
          <div className="tp-quick-preview-devices" role="group" aria-label={copy("ទំហំអេក្រង់", "Viewport size")}>
            <button
              type="button"
              className="tp-quick-device-btn"
              aria-pressed={device === "phone"}
              onClick={() => setDevice("phone")}
            >
              <Smartphone size={15} aria-hidden="true" />
              <span>390 × 844</span>
            </button>
            <button
              type="button"
              className="tp-quick-device-btn"
              aria-pressed={device === "wide"}
              onClick={() => setDevice("wide")}
            >
              <Tablet size={15} aria-hidden="true" />
              <span>{copy("ស៊ុមធំ", "Expanded stage")}</span>
            </button>
          </div>
          {template.description && (
            <p className="tp-quick-preview-desc">{template.description}</p>
          )}
        </div>

        <div className={`tp-quick-preview-stage tp-quick-preview-stage--${device}`}>
          <TemplateFirstPageStage
            template={template}
            lang={lang}
            interactive
            priority
            framed
            onExitInteractive={onClose}
            label={`${template.name} — ${copy("គំរូផ្ទាល់", "Interactive quick preview")}`}
          />
        </div>
      </div>
    </Modal>
  );
}
