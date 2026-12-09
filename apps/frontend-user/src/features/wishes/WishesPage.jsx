import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { Link, useParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { useEventWorkspace } from "@/features/events/workspace/EventContext";
import { eventPath } from "@/features/events/workspace/eventRoutes";
import Modal from "@/shared/ui/Modal";
import { useWishes } from "./hooks/useWishes";
import { WishList } from "./components/WishList";
import { ErrorState, Pagination, SearchInput, toast } from "@/shared/ui";
import { Lock, MessageSquareHeart, AlertTriangle } from "lucide-react";
import "./WishesPage.css";

export default function WishesPage({ invitationId: propInvitationId }) {
  const params = useParams();
  const en = useLanguageStore((state) => state.lang) === "en";
  const workspace = useEventWorkspace();
  const canManageWishes = workspace?.access
    ? workspace.access.owner === true || Boolean(workspace.access.permissions?.includes("MANAGE_GUESTS"))
    : workspace?.isOwner !== false;
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [search, setSearch] = useState("");
  const [moderationFilter, setModerationFilter] = useState("all");
  const invitationId = propInvitationId || params.eventId || params.invitationId || params.id;
  const { wishes, loading, error, deletingId, approvingId, loadWishes, approveWish, deleteWish } = useWishes(invitationId);

  const pendingApprovalCount = useMemo(
    () => wishes.filter((w) => w.wishPublicConsent && !w.wishApproved).length,
    [wishes]
  );
  const approvedCount = useMemo(
    () => wishes.filter((w) => Boolean(w.wishApproved)).length,
    [wishes]
  );

  const handleApproveWish = async (wish) => {
    const result = await approveWish(wish);
    if (result?.success) {
      if (typeof toast.success === "function") {
        toast.success(en ? "Wish approved for public display" : "បានអនុញ្ញាតឱ្យបង្ហាញសារជូនពរជាសាធារណៈ");
      }
    }
  };

  const filteredWishes = useMemo(() => {
    return wishes.filter((w) => {
      if (moderationFilter === "pending" && !(w.wishPublicConsent && !w.wishApproved)) return false;
      if (moderationFilter === "approved" && !w.wishApproved) return false;
      if (!search.trim()) return true;
      const term = search.trim().toLowerCase();
      return (
        (w.guestName || "").toLowerCase().includes(term) ||
        (w.message || w.content || "").toLowerCase().includes(term)
      );
    });
  }, [wishes, search, moderationFilter]);

  const { visible, pagination } = useCollectionPage(filteredWishes, `${search}:${moderationFilter}`);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteError("");
    const result = await deleteWish(deleteTarget);
    if (result?.success) {
      setDeleteTarget(null);
      setDeleteError("");
      if (typeof toast.success === "function") {
        toast.success(en ? "Wish deleted successfully" : "បានលុបសារជូនពររួចរាល់");
      } else if (typeof toast === "function") {
        toast(en ? "Wish deleted successfully" : "បានលុបសារជូនពររួចរាល់");
      }
    } else {
      setDeleteError(
        result?.error ||
          (en ? "Failed to delete wish. Please retry." : "មិនអាចលុបសារបានទេ។ សូមព្យាយាមម្ដងទៀត។")
      );
    }
  };

  const handleCloseModal = () => {
    if (!deletingId) {
      setDeleteTarget(null);
      setDeleteError("");
    }
  };

  return (
    <main className="dash-main wishes-page workspace-page">
      <header className="dash-page-header wishes-header">
        <div>
          <span className="dash-kicker">
            <MessageSquareHeart size={14} className="inline mr-1" aria-hidden="true" />
            {en ? "Guest Messages" : "សារពីភ្ញៀវ"}
          </span>
          {loading && wishes.length > 0 && <LoadingRegion />}
          <div className="wishes-title-row">
            <h1>{en ? "Wishes from your guests" : "ពាក្យជូនពរពីភ្ញៀវ"}</h1>
            {wishes.length > 0 && (
              <span className="wishes-counter-badge">
                {wishes.length} {en ? "wishes" : "សារ"}
              </span>
            )}
          </div>
          <p className="wishes-subtitle">
            {en
              ? "Read congratulations and blessings sent by your friends and family."
              : "អានពាក្យជូនពរ និងមនោសញ្ចេតនាដ៏កក់ក្តៅពីមិត្តភក្តិ និងក្រុមគ្រួសាររបស់អ្នក។"}
          </p>
          <p className="wishes-privacy-note">
            <Lock size={13} aria-hidden="true" />
            <span>
              {en
                ? "Private to event organizers by default; deleted wishes cannot be recovered."
                : "សារទាំងនេះត្រូវបានរក្សាជាឯកជនសម្រាប់អ្នករៀបចំកម្មវិធី ហើយសារដែលបានលុបមិនអាចយកមកវិញបានទេ។"}
            </span>
          </p>
        </div>
      </header>

      {error ? (
        <ErrorState message={error} onRetry={loadWishes} />
      ) : loading && !wishes.length ? (
        <PageSkeleton layout="list" />
      ) : (
        <>
          {wishes.length > 0 && (
            <div className="wishes-toolbar">
              <SearchInput value={search} onChange={event => setSearch(event.target.value)} onClear={() => setSearch('')} ariaLabel={en ? 'Search wishes' : 'ស្វែងរកពាក្យជូនពរ'} placeholder={en ? 'Search guest names or messages…' : 'ស្វែងរកឈ្មោះភ្ញៀវ ឬសារ…'} resultCount={filteredWishes.length} />
              <div className="wishes-moderation-tabs" role="group" aria-label={en ? "Moderation filter" : "តម្រងការត្រួតពិនិត្យ"}>
                {[
                  { id: "all", label: en ? `All (${wishes.length})` : `ទាំងអស់ (${wishes.length})` },
                  { id: "pending", label: en ? `Pending (${pendingApprovalCount})` : `រង់ចាំអនុញ្ញាត (${pendingApprovalCount})` },
                  { id: "approved", label: en ? `Published (${approvedCount})` : `បានបង្ហាញ (${approvedCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={moderationFilter === tab.id}
                    onClick={() => setModerationFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {search && (
                <span className="wishes-search-count">
                  {filteredWishes.length} / {wishes.length}
                </span>
              )}
            </div>
          )}

          <WishList
            wishes={visible}
            onDelete={canManageWishes ? (id) => {
              setDeleteError("");
              setDeleteTarget(id);
            } : undefined}
            onApprove={canManageWishes ? handleApproveWish : undefined}
            deletingId={deletingId}
            approvingId={approvingId}
          />

          {wishes.length === 0 && workspace && (
            <div className="wishes-next-action">
              <Link
                className="workspace-button primary"
                to={eventPath(
                  invitationId,
                  workspace.event.status === "PUBLISHED" ? "delivery" : "invitation"
                )}
              >
                {en
                  ? workspace.event.status === "PUBLISHED"
                    ? "Share your invitation"
                    : "Review your invitation"
                  : workspace.event.status === "PUBLISHED"
                  ? "ចែករំលែកសំបុត្រអញ្ជើញរបស់អ្នក"
                  : "ពិនិត្យសំបុត្រអញ្ជើញរបស់អ្នក"}
              </Link>
            </div>
          )}
          {wishes.length > 0 && <Pagination {...pagination} loading={loading} />}
        </>
      )}

      <Modal
        isOpen={deleteTarget !== null}
        onClose={handleCloseModal}
        title={en ? "Delete this wish?" : "លុបសារជូនពរនេះឬ?"}
      >
        <div className="wishes-dialog-body">
          <p>{en ? "This message will be permanently removed." : "សារនេះនឹងត្រូវលុបជាអចិន្ត្រៃយ៍។"}</p>

          {deleteError && (
            <div className="wishes-delete-error" role="alert">
              <AlertTriangle size={18} className="flex-shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}

          <div className="wishes-dialog-actions">
            <button
              type="button"
              className="workspace-button"
              disabled={Boolean(deletingId)}
              onClick={handleCloseModal}
            >
              {en ? "Cancel" : "បោះបង់"}
            </button>
            <button
              type="button"
              className="workspace-button danger"
              disabled={Boolean(deletingId)}
              onClick={handleDeleteConfirm}
            >
              {deletingId
                ? en
                  ? "Deleting…"
                  : "កំពុងលុប…"
                : en
                ? "Delete wish"
                : "លុបសារ"}
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
