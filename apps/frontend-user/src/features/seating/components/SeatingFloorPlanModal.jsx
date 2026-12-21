import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useEffect } from "react";
import { Sparkles, Utensils, X } from "lucide-react";
import { SeatingFloorPlan } from "./SeatingFloorPlan";
import "./SeatingFloorPlan.css";

export function SeatingFloorPlanModal({
    isOpen,
    onClose,
    tables = [],
    guestTable = "",
    guestSeat = "",
    venueName = "",
    invitationId = null,
}) {
  const uiCopy = useUiCopy();
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="sfp-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
            <div className="sfp-modal-dialog" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="sfp-modal-head">
                    <div>
                        <h3>
                            <Sparkles size={16} strokeWidth={1.75} style={{ color: "#b98b42", marginRight: "6px" }} aria-hidden="true" />
                            {uiCopy("ប្លង់ទីតាំងតុក្នុងសាលការ", "Venue seating plan")}
                        </h3>
                        <p>
                            {venueName ? `${venueName} • ` : ""}
                            {guestTable ? (
                                <span style={{ color: "#b98b42", fontWeight: 700 }}>
                                    {uiCopy("តុរបស់អ្នក៖", "Your table:")} {guestTable} {guestSeat ? `(${guestSeat})` : ""}
                                </span>
                            ) : (
                                uiCopy("សូមពិនិត្យមើលទីតាំងតុនីមួយៗក្នុងសាលមង្គលការ", "View table locations in the wedding hall")
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="sfp-modal-close"
                        onClick={onClose}
                        aria-label={uiCopy("បិទ", "Close")}
                    >
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>

                {/* Body */}
                <div className="sfp-modal-body">
                    {tables.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "60px 20px", color: "#7d6443" }}>
                            <Utensils size={36} strokeWidth={1.4} style={{ opacity: 0.5, marginBottom: "8px" }} aria-hidden="true" />
                            <p style={{ fontWeight: 700 }}>{uiCopy("មិនទាន់មានទិន្នន័យប្លង់តុនៅឡើយទេ", "No floor plan data yet")}</p>
                        </div>
                    ) : (
                        <SeatingFloorPlan
                            tables={tables}
                            readOnly={true}
                            highlightTableName={guestTable}
                            invitationId={invitationId}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default SeatingFloorPlanModal;
