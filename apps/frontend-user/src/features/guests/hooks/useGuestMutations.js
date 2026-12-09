import { feedback, refreshAccess } from "@/shared/feedback/feedback";
import { useEventWorkspace } from "@/features/events/workspace/EventContext";
import { useState } from "react";
import { guestService } from "@/features/guests/api/guestApi";
import { deliveryService } from "@/features/invitations/api/deliveryApi";
import { saveManualGuests } from "@/shared/storage/hostPlanningStorage";
import {
  normalizeBackendGuest,
  normalizeManualGuest,
  toBackendGuestPayload,
  toManualGuest,
} from "../model/guestMappers";
import { SEND_STATUS } from "../model/guestConstants";

function invitationId(invitation) {
  return invitation?.id || invitation?.invitationId;
}

function hasSentStatus(guest) {
  return ["SENT", "OPENED", "RESPONDED", SEND_STATUS.sent, SEND_STATUS.opened, SEND_STATUS.responded]
    .includes(String(guest?.sendStatus || "").toUpperCase());
}

export function useGuestMutations({
  eventId,
  backendInvitation,
  setManualGuests,
  backendGuests,
  setBackendGuests,
  refreshData,
}) {
  const workspace = useEventWorkspace();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const saveGuest = async (form, editingId) => {
    setSaving(true);
    setError("");
    let optimisticId = null;

    try {
      if (/^[1-9]\d*$/.test(String(eventId)) && !backendInvitation) throw new Error("Event data is still loading");
      const backendIdToUse = backendInvitation ? invitationId(backendInvitation) : null;
      const targetBackendGuest = editingId
        ? backendGuests.find((item) => String(item.id) === String(editingId))
        : null;

      if (backendIdToUse) {
        if (editingId && !targetBackendGuest) {
          throw new Error("Guest not found in this invitation");
        }
        const payload = toBackendGuestPayload(form, targetBackendGuest?.raw);
        optimisticId = editingId ? targetBackendGuest.id : `optimistic-${Date.now()}-${Math.random()}`;
        const optimisticGuest = {
          ...normalizeBackendGuest({ ...(targetBackendGuest || {}), ...payload, id: optimisticId }),
          pending: true,
        };

        setBackendGuests((current) => editingId
          ? current.map((item) => String(item.id) === String(targetBackendGuest.id) ? optimisticGuest : item)
          : [...current, optimisticGuest]);

        let savedBackend;
        if (targetBackendGuest) {
          savedBackend = await guestService.updateForInvitation(
            backendIdToUse,
            targetBackendGuest.backendId || targetBackendGuest.id,
            payload
          );
        } else {
          savedBackend = await guestService.createForInvitation(backendIdToUse, payload);
        }

        const normalized = {
          ...normalizeBackendGuest(savedBackend || { ...(targetBackendGuest || {}), ...payload, id: optimisticId }),
          pending: false,
        };

        setBackendGuests((current) => {
          const index = current.findIndex((item) => String(item.id) === String(optimisticId));
          if (index < 0) return current.some((item) => String(item.id) === String(normalized.id))
            ? current.map((item) => String(item.id) === String(normalized.id) ? normalized : item)
            : [...current, normalized];
          return current.map((item, itemIndex) => itemIndex === index ? normalized : item);
        });
      } else {
        const guestToSave = toManualGuest(form, editingId);
        setManualGuests((current) => {
          const next = editingId
            ? current.map((item) => (item.id === editingId ? guestToSave : item))
            : [...current, guestToSave];
          saveManualGuests(next, eventId);
          return next;
        });
      }

      refreshAccess();
      return true;
    } catch (err) {
      feedback.explain(err, { event: workspace, permission: "MANAGE_GUESTS" });
      if (backendInvitation) {
        setBackendGuests((current) => editingId
          ? current.map((item) => String(item.id) === String(editingId) ? backendGuests.find((guest) => String(guest.id) === String(editingId)) || item : item)
          : current.filter((item) => String(item.id) !== String(optimisticId)));
      }
      setError(err?.message || "Could not save guest record");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteGuest = async (guestToDelete) => {
    if (!guestToDelete) return false;
    setSaving(true);
    setError("");

    try {
      if (/^[1-9]\d*$/.test(String(eventId)) && !backendInvitation) throw new Error("Event data is still loading");
      const backendIdToUse = backendInvitation ? invitationId(backendInvitation) : null;

      if (
        backendIdToUse &&
        guestToDelete.source === "backend" &&
        (guestToDelete.backendId || guestToDelete.id)
      ) {
        await guestService.removeFromInvitation(
            backendIdToUse,
            guestToDelete.backendId || guestToDelete.id
          );
        setBackendGuests((current) =>
          current.filter((item) => String(item.id) !== String(guestToDelete.id))
        );
      }

      setManualGuests((current) => {
        const next = current.filter((item) => String(item.id) !== String(guestToDelete.id));
        saveManualGuests(next, eventId);
        return next;
      });

      await refreshData();
      refreshAccess();
      return true;
    } catch (err) {
      feedback.explain(err, { event: workspace, permission: "MANAGE_GUESTS" });
      setError(err?.message || "Could not remove guest");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const importGuests = async (importedList) => {
    setSaving(true);
    setError("");

    try {
      if (/^[1-9]\d*$/.test(String(eventId)) && !backendInvitation) throw new Error("Event data is still loading");
      const backendIdToUse = backendInvitation ? invitationId(backendInvitation) : null;
      if (backendIdToUse) {
        // Collect existing phones and emails to prevent 409 Conflict with already-saved guests
        const existingPhones = new Set(
          (backendGuests || [])
            .map((g) => (g.phone ? String(g.phone).replace(/[^0-9]/g, "") : ""))
            .filter(Boolean)
        );
        const existingEmails = new Set(
          (backendGuests || [])
            .map((g) => (g.email ? String(g.email).trim().toLowerCase() : ""))
            .filter(Boolean)
        );

        const seenPhones = new Set(existingPhones);
        const seenEmails = new Set(existingEmails);
        const toImport = [];

        for (const guest of importedList) {
          const rawPhone = guest.phone ? String(guest.phone).replace(/[^0-9]/g, "") : null;
          const rawEmail = guest.email ? String(guest.email).trim().toLowerCase() : null;

          const isDuplicate =
            (rawPhone && seenPhones.has(rawPhone)) ||
            (rawEmail && seenEmails.has(rawEmail));

          if (isDuplicate) {
            continue;
          }

          if (rawPhone) seenPhones.add(rawPhone);
          if (rawEmail) seenEmails.add(rawEmail);
          toImport.push(guest);
        }

        if (toImport.length === 0) {
          const msg = "ភ្ញៀវទាំងអស់ក្នុង File នេះមានលេខទូរស័ព្ទ ឬ Email នៅក្នុងប្រព័ន្ធរួចរាល់ហើយ (ស្ទួន)";
          setError(msg);
          return false;
        }

        const payloadList = toImport.map(form => toBackendGuestPayload(form));
        await guestService.importForInvitation(backendIdToUse, payloadList);
      } else {
        const normalizedNew = importedList.map(normalizeManualGuest);
        setManualGuests((current) => {
          const next = [...current, ...normalizedNew];
          saveManualGuests(next, eventId);
          return next;
        });
      }

      await refreshData();
      refreshAccess();
      return true;
    } catch (err) {
      feedback.explain(err, { event: workspace, permission: "MANAGE_GUESTS" });
      const is409 = err?.status === 409 || err?.data?.code === "GUEST_DUPLICATE";
      const errorMsg = is409
        ? "មានភ្ញៀវដែលមានលេខទូរស័ព្ទ ឬ Email ដូចគ្នានៅក្នុងប្រព័ន្ធរួចហើយ (Conflict 409)"
        : err?.message || "Could not import guests";
      setError(errorMsg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const markGuestAsSent = async (guest) => {
    if (!guest || saving) return false;
    const latestGuest = backendGuests.find(item => String(item.backendId || item.id) === String(guest.backendId || guest.id)) || guest;
    if (hasSentStatus(latestGuest)) return true;
    setSaving(true); setError("");
    try {
      const backendIdToUse = backendInvitation ? invitationId(backendInvitation) : null;
      if (backendIdToUse && guest.source === "backend") {
        if (backendInvitation?.status && backendInvitation.status !== "PUBLISHED") {
          setError("សូមផ្សព្វផ្សាយធៀបអញ្ជើញជាមុនសិន មុននឹងសម្គាល់ថាបានផ្ញើ។");
          return false;
        }
        await deliveryService.markShared(backendIdToUse, guest.backendId || guest.id);
        await refreshData();
      } else {
        if (/^[1-9]\d*$/.test(String(eventId))) throw new Error("Event data is still loading");
        setManualGuests(current => {
          const next = current.map(g => String(g.id) === String(guest.id) && !hasSentStatus(g) ? { ...g, sendStatus: SEND_STATUS.sent } : g);
          saveManualGuests(next, eventId);
          return next;
        });
      }
      refreshAccess();
      return true;
    } catch (err) {
      feedback.explain(err, { event: workspace, permission: "MANAGE_GUESTS" }); setError(err.message || "Could not record manual sharing"); return false; }
    finally { setSaving(false); }
  };

  return {
    saving,
    error,
    setError,
    saveGuest,
    deleteGuest,
    importGuests,
    markGuestAsSent,
  };
}
