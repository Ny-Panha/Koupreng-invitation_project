import { PageSkeleton } from '@/shared/ui/LoadingState';
import { useLanguageStore } from "@/stores/useLanguageStore";
import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ErrorState, toast } from "@/shared/ui";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { useAiAssistant } from "./hooks/useAiAssistant";
import AssistantComposer from "./components/AssistantComposer";
import AssistantResult from "./components/AssistantResult";
import { toInvitationStoryUpdate } from "./model/invitationContent";
import "./AiAssistantPage.css";

export default function AiAssistantPage() {
  const en = useLanguageStore(state => state.lang) === "en";
  const copy = (kh, english) => en ? english : kh;
  const { eventId, id = eventId, invitationId: paramInvId } = useParams();
  const invitationId = id || paramInvId;
  const navigate = useNavigate();

  const [invitation, setInvitation] = useState(null);
  const [invLoading, setInvLoading] = useState(true);
  const [invError, setInvError] = useState("");

  const { loading, error: aiError, response, generate } = useAiAssistant();

  const [form, setForm] = useState({
    action: "copy",
    eventType: "WEDDING",
    coupleNames: "",
    hostName: "",
    eventDate: "",
    venueName: "",
    language: "Khmer",
    tone: "formal",
    notes: "",
  });

  useEffect(() => {
    let active = true;
    if (!invitationId) {
      setInvLoading(false);
      return;
    }

    setInvLoading(true);
    setInvError("");

    invitationService
      .get(invitationId)
      .then((data) => {
        if (!active) return;
        setInvitation(data);
        setForm((prev) => ({
          ...prev,
          eventType: data.eventType || prev.eventType || "WEDDING",
          coupleNames: data.title || data.slug || "",
          hostName: data.groomName || data.brideName || data.hostName || "",
          venueName: data.venueName || "",
          eventDate: data.eventDate || "",
        }));
      })
      .catch((err) => {
        if (active) setInvError(err?.message || "Could not load invitation context");
      })
      .finally(() => {
        if (active) setInvLoading(false);
      });

    return () => {
      active = false;
    };
  }, [invitationId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const resolvedEventType = form.eventType || invitation?.eventType || "WEDDING";
    generate(form.action, {
      language: form.language,
      tone: form.tone,
      eventType: resolvedEventType,
      coupleNames: form.coupleNames,
      hostName: form.hostName,
      venueName: form.venueName,
      eventDate: form.eventDate,
      notes: form.notes,
    });
  };

  const handleApply = async (appliedText) => {
    if (!invitationId) return;
    try {
      if (invitation) {
        await invitationService.update(
          invitationId,
          toInvitationStoryUpdate(invitation, appliedText),
        );
      }
      toast.success(en ? "Saved to invitation story" : "បានរក្សាទុកក្នុងផ្នែករឿងរ៉ាវរួចរាល់");
      navigate(`/app/events/${invitationId}/invitation`);
    } catch {
      toast.error(en ? "Could not save text" : "មិនអាចរក្សាទុកអត្ថបទបានទេ។ សូមព្យាយាមម្ដងទៀត។");
    }
  };

  return (
    <main className="dash-main pe-ai-page">
      <div>
        <Link
          to={invitationId ? `/app/events/${invitationId}/invitation` : "/app/events"}
          className="pe-ai-back-link"
        >
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{copy("ត្រឡប់ទៅផ្ទាំងរចនាធៀបអញ្ជើញ", "Back to invitation editor")}</span>
        </Link>
      </div>

      <header className="dash-page-header">
        <div>
          <span className="dash-kicker" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
            <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" /> {copy("ជំនួយការរៀបចំកម្មវិធីគូព្រេង", "Koupreng Event Copilot")}
          </span>
          <h1>{copy("ជំនួយការសរសេរខ្លឹមសារធៀបអញ្ជើញ", "Invitation writing helper")}</h1>
          <p>{copy("រៀបចំអត្ថបទអញ្ជើញ រឿងរ៉ាវស្នេហា និងលិខិតផ្លូវការ។ ពិនិត្យអត្ថបទមុនប្រើប្រាស់។", "Draft invitation wording, a love story or a formal letter. Review the result before using it.")}</p>
        </div>
      </header>

      {invitation && !invError && !invLoading && (
        <section className="pe-ai-copilot-brief" aria-label={copy("សង្ខេបព័ត៌មានកម្មវិធីពិត", "Verified event context")}>
          <div className="pe-ai-copilot-facts">
            <div>
              <span className="pe-ai-copilot-label">{copy("ព័ត៌មានពិតពីកម្មវិធី", "Verified event facts")}</span>
              <strong>{invitation.title || invitation.slug || copy("កម្មវិធីគ្មានចំណងជើង", "Untitled event")}</strong>
              <p>
                {invitation.eventDate || copy("មិនទាន់មានកាលបរិច្ឆេទ", "Date not set")}
                {" · "}
                {invitation.venueName || copy("មិនទាន់មានទីតាំង", "Venue not set")}
              </p>
            </div>
            <div className="pe-ai-copilot-gaps">
              {!invitation.venueName && (
                <span className="pe-ai-gap-chip">{copy("ខ្វះឈ្មោះទីតាំង", "Venue missing")}</span>
              )}
              {!invitation.eventDate && (
                <span className="pe-ai-gap-chip">{copy("ខ្វះកាលបរិច្ឆេទ", "Date missing")}</span>
              )}
              {invitation.venueName && invitation.eventDate && (
                <span className="pe-ai-ready-chip">{copy("ព័ត៌មានស្នូលគ្រប់គ្រាន់សម្រាប់ព្រាងអត្ថបទ", "Core event details verified")}</span>
              )}
            </div>
          </div>

          <div className="pe-ai-copilot-prompts" role="group" aria-label={copy("គំរូសំណួររហ័ស", "Quick copilot prompts")}>
            {[
              {
                id: "kh-formal",
                label: copy("អញ្ជើញភ្ញៀវខ្មែរផ្លូវការ", "Formal Khmer invite"),
                patch: { action: "formal", language: "Khmer", tone: "formal", notes: copy("សូមប្រើពាក្យពេចន៍ប្រពៃណីខ្មែរថ្លៃថ្នូរ និងគោរពភ្ញៀវកិត្តិយស។", "Use dignified formal Khmer wording suitable for respected guests.") },
              },
              {
                id: "bilingual-story",
                label: copy("រឿងរ៉ាវស្នេហាគូស្វាមីភរិយា", "Couple love story"),
                patch: { action: "story", language: en ? "English" : "Khmer", tone: "warm", notes: copy("រៀបរាប់ពីការជួបគ្នា និងការសន្យារួមដំណើរជីវិតដោយកក់ក្ដៅ។", "Tell a warm narrative about meeting and celebrating together with family.") },
              },
              {
                id: "timeline-plan",
                label: copy("គម្រោងពេលវេលាមង្គលការ", "Ceremony schedule"),
                patch: { action: "timeline", language: en ? "English" : "Khmer", tone: "traditional", notes: copy("បង្កើតតារាងពេលវេលាពិធីប្រពៃណីខ្មែរច្បាស់លាស់។", "Suggest a clear chronological Cambodian wedding ceremony schedule.") },
              },
              {
                id: "translate-copy",
                label: copy("បកប្រែសម្រាប់ភ្ញៀវបរទេស", "Translate wording"),
                patch: { action: "translate", language: "English", tone: "polite", notes: copy("បកប្រែខ្លឹមសារកម្មវិធីទៅជាភាសាអង់គ្លេសប្រកបដោយសីលធម៌ និងកក់ក្ដៅ។", "Translate invitation wording clearly for international guests.") },
              },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="pe-secondary-btn pe-ai-chip-btn"
                onClick={() => setForm((prev) => ({ ...prev, ...chip.patch }))}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {invError ? (
        <ErrorState message={invError} />
      ) : invLoading ? (
        <PageSkeleton />
      ) : (
        <div className={`pe-ai-layout${response ? " has-result" : ""}`}>
          <section className="pe-ai-panel">
            <AssistantComposer
              form={form}
              setForm={setForm}
              loading={loading}
              onSubmit={handleSubmit}
            />
          </section>

          {response && (
            <section>
              <AssistantResult response={response} onApply={handleApply} />
            </section>
          )}
        </div>
      )}

      {aiError && <ErrorState message={aiError} />}
    </main>
  );
}
