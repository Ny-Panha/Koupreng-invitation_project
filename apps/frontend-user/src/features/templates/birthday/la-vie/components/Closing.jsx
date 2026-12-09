import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Crown } from "lucide-react";

export default function Closing({ event, copy }) {
  return (
    <footer className="lv-closing">
      <motion.div className="lv-closing-inner" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.45 }}>
        <p className="lv-closing-thank">
          {copy(
            "សូមថ្លែងអំណរគុណដល់វត្តមាន និងពាក្យជូនពរដ៏កក់ក្តៅរបស់លោកអ្នក។",
            "Thank you for sharing in the warmth and joy of this golden milestone."
          )}
        </p>
        <p className="lv-closing-sign">
          {copy(event.celebrant.nameKm, event.celebrant.nameEn)}
        </p>

        <div className="lv-brand-mark">
          <Crown size={18} aria-hidden="true" />
          <span>KOUPRENG · ROYAL CELEBRATION</span>
        </div>

        <Link to="/templates" className="lv-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{copy("ត្រឡប់ទៅកាតាឡុកគំរូ", "Back to template collection")}</span>
        </Link>
      </motion.div>
    </footer>
  );
}
