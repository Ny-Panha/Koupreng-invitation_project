import { CheckCircle2, Trash2 } from "lucide-react";
import { useLanguageStore } from "@/stores/useLanguageStore";

export function WishCard({ wish, onDelete, onApprove, isDeleting, isApproving }) {
  const en = useLanguageStore(state => state.lang) === "en";
  const wishId = wish.rsvpId ?? wish.id;
  return (
    <div className="wish-card">
      <div className="wish-card-header">
        <div className="wish-author-info">
          <div className="wish-avatar">
            {wish.guestName?.charAt(0)?.toUpperCase() || "G"}
          </div>
          <div>
            <h4 className="wish-name">{wish.guestName || "ភ្ញៀវកិត្តិយស"}</h4>
            {(wish.createdAt || wish.respondedAt) && (
              <span className="wish-date">
                {new Date(wish.createdAt || wish.respondedAt).toLocaleDateString(en ? "en-US" : "km-KH", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}
          </div>
        </div>

        <div className="wish-card-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          {wish.wishApproved && (
            <span className="wish-status-badge" style={{ fontSize: "0.75rem", padding: "3px 10px", borderRadius: "999px", background: "#ecfdf5", color: "#065f46", fontWeight: 600 }}>
              {en ? "Published" : "បានបង្ហាញជាសាធារណៈ"}
            </span>
          )}
          {onApprove && wish.wishPublicConsent && !wish.wishApproved && (
            <button
              type="button"
              className="wish-approve-btn"
              disabled={isApproving}
              onClick={() => onApprove(wish)}
              title={en ? "Approve for public wall" : "អនុញ្ញាតឱ្យបង្ហាញជាសាធារណៈ"}
              style={{ minHeight: "36px", padding: "4px 12px", borderRadius: "8px", border: "1px solid #166534", color: "#166534", background: "#f0fdf4", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
            >
              <CheckCircle2 size={14} className="inline mr-1" aria-hidden="true" />
              <span>{isApproving ? "…" : en ? "Approve" : "អនុញ្ញាតបង្ហាញ"}</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="wish-delete-btn"
              disabled={isDeleting}
              onClick={() => onDelete(wishId)}
              title={en ? "Delete wish" : "លុបពាក្យជូនពរ"}
            >
              <Trash2 size={14} className="inline mr-1" aria-hidden="true" />
              <span>{isDeleting ? "…" : en ? "Delete wish" : "លុបពាក្យជូនពរ"}</span>
            </button>
          )}
        </div>
      </div>

      <p className="wish-message">{wish.message || wish.content}</p>
    </div>
  );
}

export default WishCard;
