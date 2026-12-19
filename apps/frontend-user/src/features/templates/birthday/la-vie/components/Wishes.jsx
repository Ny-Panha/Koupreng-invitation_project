import { scrollReveal } from "../animations/scrollReveal";
import { motion } from "framer-motion";
import { MessageSquareHeart } from "lucide-react";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";
import WishesScrollViewport from "../../../shared/v10/WishesScrollViewport";

export default function Wishes({ event, copy }) {
  const wishes = Array.isArray(event?.initialWishes) ? event.initialWishes : [];

  return (
    <section id="lv-wishes" className="lv-section">
      <motion.div
        className="lv-block"
        {...scrollReveal}
      >
        <p className="lv-section-kicker">{copy("សៀវភៅជូនពរ", "GUESTBOOK")}</p>
        <h2 className="lv-section-title">{copy("ពាក្យជូនពរថ្ងៃខួបកំណើត", "Birthday Wishes")}</h2>

        <p className="lv-section-sub">
          {copy("ពាក្យជូនពរទាំងអស់ត្រូវបានបង្ហាញពីទម្រង់បញ្ជាក់វត្តមាន (RSVP)។", "Wishes are shared from guest RSVP submissions.")}
        </p>

        <WishesScrollViewport
          items={wishes}
          visibleLimit={4}
          as="div"
          listClassName="lv-wish-list"
          ariaLabel={copy("ពាក្យជូនពរថ្ងៃខួបកំណើត", "Birthday Wishes")}
          english={copy("kh", "en") === "en"}
          renderItem={(w) => (
            <article className="lv-wish-card" key={w.id}>
              <MessageSquareHeart size={16} className="lv-wish-icon" aria-hidden="true" />
              <p className="lv-wish-text">{w.message}</p>
              <footer className="lv-wish-meta">
                <span>— {w.author} —</span>
                <small>{w.createdAt}</small>
              </footer>
            </article>
          )}
        />

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
