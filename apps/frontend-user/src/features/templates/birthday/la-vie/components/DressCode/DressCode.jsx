import { motion } from "framer-motion";
import { DressCodeSilhouette, GoldOrnamentDivider } from "../../assets/RoyalDecorations";

export default function DressCode({ event, copy }) {
  const { dressCode } = event;
  return (
    <section id="lv-dresscode" className="lv-section">
      <motion.div
        className="lv-block"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55 }}
      >
        <p className="lv-section-kicker">{copy("ការណែនាំសម្លៀកបំពាក់", "ATTIRE GUIDE")}</p>
        <h2 className="lv-section-title">{copy(dressCode.titleKm, dressCode.titleEn)}</h2>
        <p className="lv-section-sub">{copy(dressCode.subtitleKm, dressCode.subtitleEn)}</p>

        <div className="lv-dress-card">
          <DressCodeSilhouette />
          <h3>{copy(dressCode.themeTitleKm, dressCode.themeTitleEn)}</h3>
          <p>{copy(dressCode.themeDescKm, dressCode.themeDescEn)}</p>

          <div className="lv-swatches" role="list" aria-label={copy("ពណ៌សម្លៀកបំពាក់", "Suggested attire colors")}>
            {dressCode.swatches.map((swatch) => (
              <div className="lv-swatch" role="listitem" key={swatch.hex}>
                <span className="lv-swatch-dot" style={{ backgroundColor: swatch.hex }} />
                <span className="lv-swatch-label">{copy(swatch.nameKm, swatch.nameEn)}</span>
              </div>
            ))}
          </div>
        </div>

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
