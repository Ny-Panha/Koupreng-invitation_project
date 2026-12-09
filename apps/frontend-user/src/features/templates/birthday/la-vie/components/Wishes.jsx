import { scrollReveal } from "../animations/scrollReveal";
import { useState } from "react";
import { motion } from "framer-motion";
import { MessageSquareHeart, Send } from "lucide-react";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";

export default function Wishes({ event, copy }) {
  const [wishes, setWishes] = useState(event.initialWishes);
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");

  const handlePost = (e) => {
    e.preventDefault();
    if (!author.trim() || !message.trim()) return;
    setWishes((prev) => [
      {
        id: `wish-${Date.now()}`,
        author: author.trim(),
        message: message.trim(),
        createdAt: copy("ឥឡូវនេះ", "Just now"),
      },
      ...prev,
    ]);
    setAuthor("");
    setMessage("");
  };

  return (
    <section id="lv-wishes" className="lv-section">
      <motion.div
        className="lv-block"
        {...scrollReveal}
      >
        <p className="lv-section-kicker">{copy("សៀវភៅជូនពរ", "GUESTBOOK")}</p>
        <h2 className="lv-section-title">{copy("ពាក្យជូនពរថ្ងៃខួបកំណើត", "Birthday Wishes")}</h2>

        <p className="lv-section-sub">{copy("សាកល្បងប៉ុណ្ណោះ។ ពាក្យជូនពរបង្ហាញរហូតដល់អ្នកផ្ទុកទំព័រឡើងវិញ។", "Preview only. Wishes appear here until you refresh.")}</p>
        <details className="lv-entry-form"><summary>{copy("សរសេរពាក្យជូនពរ", "Write a wish")}</summary>
        <form className="lv-form-card lv-wish-form" onSubmit={handlePost}>
          <div className="lv-field">
            <label htmlFor="lv-wish-author">{copy("ឈ្មោះរបស់អ្នក", "Your name")}</label>
            <input
              id="lv-wish-author"
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={copy("ឈ្មោះអ្នកជូនពរ…", "Your name…")}
            />
          </div>
          <div className="lv-field">
            <label htmlFor="lv-wish-msg">{copy("ពាក្យជូនពរ", "Your birthday wish")}</label>
            <textarea
              id="lv-wish-msg"
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={copy("សរសេរពាក្យជូនពរដ៏កក់ក្តៅ…", "Write a warm birthday message…")}
            />
          </div>
          <button type="submit" className="lv-gold-solid-btn">
            <Send size={16} aria-hidden="true" />
            <span>{copy("ផ្ញើពាក្យជូនពរ", "Post Wish")}</span>
          </button>
        </form></details>

        <div className="lv-wish-list" aria-live="polite">
          {wishes.map((w) => (
            <article className="lv-wish-card" key={w.id}>
              <MessageSquareHeart size={16} className="lv-wish-icon" aria-hidden="true" />
              <p className="lv-wish-text">{w.message}</p>
              <footer className="lv-wish-meta">
                <span>— {w.author} —</span>
                <small>{w.createdAt}</small>
              </footer>
            </article>
          ))}
        </div>

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
