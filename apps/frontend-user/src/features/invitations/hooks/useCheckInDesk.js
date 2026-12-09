import { feedback } from "@/shared/feedback/feedback";
import { useAccessError } from "@/shared/access/useAccessError";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { guestService } from "@/features/guests/api/guestApi";
import { invitationService } from "../api/invitationApi";
import { planningService } from "@/features/planning/api/planningApi";
import { createHostRecordId, getDraft, listManualGuests, saveManualGuests, listManualCheckIns, saveManualCheckIns, listWeddingGifts, saveWeddingGifts } from "@/shared/storage";
import { localDateString } from "@/shared/utils/localDate";
import { toast } from "@/shared/ui/toast";
import { useUiCopy } from "@/shared/i18n/useUiCopy";

const initialWalkIn = () => ({ name: "", table: "", phone: "", group: "ភ្ញៀវទូទៅ", side: "ខាងកូនកំលោះ", gift: "", currency: "USD" });
const normalizeGuest = (guest) => ({ ...guest, guestName: guest.guestName || guest.name || "", groupName: guest.groupName || guest.guestGroup || "", side: guest.side || guest.sideType || "" });
const localSummary = (guests, checkIns) => ({ totalGuests: guests.length, checkedIn: checkIns.length, attendingCheckedIn: checkIns.length, remaining: Math.max(0, guests.length - checkIns.length) });

export function resolveDeskScope(rawId) {
  const id = String(rawId || "").replace(/^inv-/, "");
  const draft = /^\d+$/.test(id) ? null : getDraft(id);
  const serverId = draft?.backendInvitationId || id;
  return /^\d+$/.test(String(serverId)) ? { mode: "SERVER_BACKED_INVITATION", id: String(serverId) }
    : draft ? { mode: "LOCAL_DRAFT", id, draft } : { mode: "INVALID", id };
}

/** One desk, two deliberate persistence modes. A server failure never changes mode. */
export function useCheckInDesk(rawId, { onCheckIn, onDuplicate, limitedRoster = false, canRecordGifts = true, canManageGuests = true }) {
  const copy = useUiCopy();
  const scope = useMemo(() => resolveDeskScope(rawId), [rawId]);
  const invitationId = scope.id;
  const server = scope.mode === "SERVER_BACKED_INVITATION";
  const [invitation, setInvitation] = useState(null);
  const [guests, setGuests] = useState([]);
  const [summary, setSummary] = useState(null);
  const [checkIns, setCheckIns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError, failure] = useAccessError();
  const [token, setToken] = useState("");
  const [note, setNote] = useState("");
  const [tokenGiftAmount, setTokenGiftAmount] = useState("");
  const [tokenGiftCurrency, setTokenGiftCurrency] = useState("USD");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [celebrationData, setCelebrationData] = useState(null);
  const [celebrationGiftAmount, setCelebrationGiftAmount] = useState("");
  const [celebrationGiftCurrency, setCelebrationGiftCurrency] = useState("USD");
  const [celebrationGiftError, setCelebrationGiftError] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [scanOutcome, setScanOutcome] = useState(null);
  const [walkInModalOpen, setWalkInModalOpen] = useState(false);
  const [walkInForm, setWalkInForm] = useState(initialWalkIn);
  const [pendingWalkIn, setPendingWalkIn] = useState(null);
  const busy = useRef(false);
  const loadGeneration = useRef(0);
  const loadedScope = useRef(null);
  const [rosterPage, setRosterPage] = useState(0);
  const [rosterMeta, setRosterMeta] = useState({ totalElements: 0, totalPages: 0 });
  const rosterSearch = limitedRoster ? search : '';
  const rosterStatus = limitedRoster ? statusFilter : 'all';

  const load = useCallback(() => {
    const generation = ++loadGeneration.current;
    let active = true;
    setLoading(loadedScope.current !== invitationId); setError("");
    if (scope.mode === "LOCAL_DRAFT") {
      const localGuests = listManualGuests(invitationId).map(normalizeGuest);
      const localCheckIns = listManualCheckIns(invitationId);
      setInvitation(scope.draft); setGuests(localGuests); setCheckIns(localCheckIns);
      setSummary(localSummary(localGuests, localCheckIns)); setLoading(false);
      return () => { active = false; };
    }
    if (!server) {
      setInvitation(null); setError("Choose an existing invitation or local draft."); setLoading(false);
      return () => { active = false; };
    }
    const rosterParams = { page: rosterPage, size: 50, search: rosterSearch, status: { all: 'ALL', checked: 'CHECKED_IN', pending: 'PENDING' }[rosterStatus] || 'ALL' };
    Promise.all([invitationService.get(invitationId), limitedRoster ? guestService.checkInRoster(invitationId, rosterParams) : guestService.listByInvitation(invitationId), guestService.checkInSummary(invitationId), guestService.checkInList(invitationId)])
      .then(([invitationData, guestData, summaryData, checkInData]) => {
        if (!active || generation !== loadGeneration.current) return;
        const items = limitedRoster ? guestData?.items : guestData;
        if (!invitationData || !Array.isArray(items) || !Array.isArray(checkInData)) throw new Error("Invalid check-in response");
        if (limitedRoster) setRosterMeta({ totalElements: guestData.totalElements, totalPages: guestData.totalPages });
        loadedScope.current = invitationId;
        setInvitation(invitationData); setGuests(items.map(normalizeGuest)); setCheckIns(checkInData); setSummary(summaryData);
      })
      .catch((err) => { if (active && generation === loadGeneration.current) setError(err); })
      .finally(() => { if (active && generation === loadGeneration.current) setLoading(false); });
    return () => { active = false; };
  }, [invitationId, scope, server, limitedRoster, rosterPage, rosterSearch, rosterStatus, setError]);
  useEffect(() => {
    if (!limitedRoster) return load();
    let cancel;
    const timer = setTimeout(() => { cancel = load(); }, 250);
    return () => { clearTimeout(timer); cancel?.(); };
  }, [load, limitedRoster]);

  const refreshCheckIns = async () => {
    if (!server) return;
    try {
      const [nextSummary, items, roster] = await Promise.all([guestService.checkInSummary(invitationId), guestService.checkInList(invitationId), limitedRoster ? guestService.checkInRoster(invitationId, { page: rosterPage, size: 50, search: rosterSearch, status: { all: 'ALL', checked: 'CHECKED_IN', pending: 'PENDING' }[rosterStatus] || 'ALL' }) : Promise.resolve(null)]);
      if (!Array.isArray(items)) throw new Error("Invalid attendance response");
      if (roster) { setGuests(roster.items.map(normalizeGuest)); setRosterMeta({ totalElements: roster.totalElements, totalPages: roster.totalPages }); }
      setSummary(nextSummary); setCheckIns(items);
    } catch (err) {
      setError(`Attendance was saved, but the latest list could not be loaded. Refresh to verify. ${err.message || ""}`);
    }
  };

  const recordGiftItem = async (guestName, amount, currency, noteText) => {
    if (!canRecordGifts) throw new Error("Only the event owner can record gifts.");
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) throw new Error("Enter a gift amount greater than zero.");
    if (!["USD", "KHR"].includes(currency)) throw new Error("Choose USD or KHR.");
    const gift = { name: guestName, amount: value, currency, method: "Cash", date: localDateString(), note: noteText || "Recorded at check-in desk" };
    if (server) await planningService.createGift(invitationId, gift);
    else {
      const existing = listWeddingGifts([], invitationId).map((item) => ({ ...item, name: item.name || item.donorName || item.giverName || "", date: item.date || (item.createdAt ? localDateString(new Date(item.createdAt)) : "") }));
      saveWeddingGifts([{ ...gift, id: createHostRecordId("gift") }, ...existing], invitationId, { throwOnError: true });
    }
    toast(`Gift recorded: ${value} ${currency} — ${guestName}`);
  };

  const triggerCelebration = (guest, result) => {
    setDuplicateWarning(null);
    setCelebrationData({ guestName: guest.guestName, tableNumber: guest.tableNumber || guest.table || "", groupName: guest.groupName || "", side: guest.side || "", checkInId: result.id, guestId: result.guestId });
    setCelebrationGiftAmount("");
    setCelebrationGiftError("");
    onCheckIn?.();
  };

  const applyCheckIn = (result, guest, celebrate = true) => {
    if (!result?.id || !result?.guestId) throw new Error("The server did not confirm attendance. Refresh before retrying.");
    if (result.alreadyCheckedIn) {
      onDuplicate?.();
      const warning = { guestName: result.guestName || guest.guestName, checkedInAt: result.checkedInAt ? new Date(result.checkedInAt).toLocaleString() : "Previously", source: server ? "Server Record" : result.source };
      setDuplicateWarning(warning);
      setScanOutcome({ status: "DUPLICATE", ...warning });
      return false;
    }
    const next = [result, ...checkIns.filter((item) => String(item.guestId) !== String(result.guestId))];
    if (!server) { saveManualCheckIns(next, invitationId, { throwOnError: true }); setSummary(localSummary(guests, next)); }
    setCheckIns(next);
    setScanOutcome({ status: "SUCCESS", guestName: result.guestName || guest.guestName, tableNumber: guest.tableNumber || result.tableNumber || "", checkedInAt: result.checkedInAt });
    if (celebrate) triggerCelebration(guest, result);
    return true;
  };

  const matchLocal = (value) => guests.find((guest) => {
    const text = value.toLowerCase();
    return guest.token?.toLowerCase() === text || (guest.slug && value.includes(guest.slug))
      || String(guest.id) === value || guest.phone === value || guest.guestName?.toLowerCase() === text;
  });

  const localResult = (guest, source) => {
    const existing = checkIns.find((item) => String(item.guestId) === String(guest.id) || item.guestName?.toLowerCase() === guest.guestName.toLowerCase());
    return existing ? { ...existing, alreadyCheckedIn: true } : { id: createHostRecordId("cin"), guestId: guest.id, guestName: guest.guestName, source, note, tableNumber: guest.tableNumber || "", groupName: guest.groupName || "", side: guest.side || "", checkedInAt: new Date().toISOString() };
  };

  const isOfflineScanError = (err) => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
    const msg = String(err?.message || "").toLowerCase();
    return err?.code === "ERR_NETWORK" || err?.status === 0 || msg.includes("network error") || msg.includes("failed to fetch");
  };

  const showCheckInFailure = (err, retryToken, retryWithGift = false) => {
    if (err?.status === 401 || err?.status === 403 || err?.code === "ACCESS_DENIED") {
      setError(err);
      return;
    }
    const status = isOfflineScanError(err) ? "OFFLINE"
      : err?.code === "CHECKIN_INVALID_TOKEN" ? "INVALID"
      : err?.code === "CHECKIN_WRONG_INVITATION" ? "WRONG_EVENT"
      : "UNCONFIRMED";
    const retry = status === "OFFLINE" || status === "UNCONFIRMED";
    setScanOutcome({ status, message: err?.message, retryToken: retry ? retryToken : undefined, retryWithGift });
  };

  const performScan = async (value, withGift = false) => {
    const cleanToken = value?.trim();
    if (!cleanToken || busy.current || !invitation) return;
    setDuplicateWarning(null);
    if (server && typeof navigator !== "undefined" && navigator.onLine === false) {
      setScanOutcome({ status: "OFFLINE", retryToken: cleanToken, retryWithGift: withGift });
      return;
    }
    busy.current = true; setSaving(true); setError(""); setScanOutcome(null);
    try {
      const result = server ? await guestService.scanCheckIn(invitationId, cleanToken, note) : null;
      const rosterGuest = server ? guests.find((item) => String(item.id) === String(result?.guestId)) : null;
      const guest = server ? normalizeGuest({ ...rosterGuest, guestName: result?.guestName || rosterGuest?.guestName || copy("ភ្ញៀវ", "Guest") })
        : matchLocal(cleanToken);
      if (!guest) { setScanOutcome({ status: "INVALID" }); return; }
      const saved = server ? result : localResult(guest, withGift ? "QR Token" : "Camera QR");
      const created = applyCheckIn(saved, guest);
      if (server) await refreshCheckIns();
      if (created && withGift && tokenGiftAmount) {
        try { await recordGiftItem(guest.guestName, tokenGiftAmount, tokenGiftCurrency, note); }
        catch (err) {
          setCelebrationGiftAmount(tokenGiftAmount); setCelebrationGiftCurrency(tokenGiftCurrency);
          setCelebrationData(current => current && { ...current, giftNote: note });
          setCelebrationGiftError(err?.message || copy("មិនមានការបញ្ជាក់ពីការកត់ត្រាចំណងដៃទេ។", "Gift save was not confirmed."));
        }
      }
      if (withGift) { setToken(""); setNote(""); setTokenGiftAmount(""); }
    } catch (err) {
      showCheckInFailure(err, cleanToken, withGift);
    }
    finally { busy.current = false; setSaving(false); }
  };
  const scan = (event) => { event?.preventDefault(); return performScan(token, true); };
  const handleCameraScan = (value) => performScan(value);

  const manual = async (guest) => {
    if (busy.current || !invitation) return;
    setDuplicateWarning(null);
    if (server && typeof navigator !== "undefined" && navigator.onLine === false) {
      setScanOutcome({ status: "OFFLINE" });
      return;
    }
    busy.current = true; setSaving(true); setError(""); setScanOutcome(null);
    try {
      const result = server ? await guestService.manualCheckIn(invitationId, guest.id, note) : localResult(guest, "Manual Desk");
      applyCheckIn(result, guest);
      if (server) await refreshCheckIns();
    } catch (err) {
      showCheckInFailure(err);
    }
    finally { busy.current = false; setSaving(false); }
  };

  const closeCelebration = () => {
    setCelebrationData(null); setCelebrationGiftAmount(""); setCelebrationGiftError("");
  };
  const dismissCelebration = async () => {
    if (busy.current) return;
    if (celebrationGiftAmount && !await feedback.confirm({
      title: copy("បោះបង់ការបញ្ចូលចំណងដៃ?", "Discard gift entry?"),
      message: copy("វត្តមានត្រូវបានកត់ត្រារួចហើយ។", "Attendance is already recorded."),
    })) return;
    closeCelebration();
  };
  const handleSaveCelebrationAndClose = async () => {
    if (busy.current) return;
    busy.current = true; setSaving(true); setCelebrationGiftError("");
    try {
      if (celebrationData && celebrationGiftAmount) await recordGiftItem(celebrationData.guestName, celebrationGiftAmount, celebrationGiftCurrency, celebrationData.giftNote || "Gift recorded at check-in");
      closeCelebration();
    } catch (err) { setCelebrationGiftError(err?.message || copy("មិនមានការបញ្ជាក់ពីការកត់ត្រាចំណងដៃទេ។", "Gift save was not confirmed.")); }
    finally { busy.current = false; setSaving(false); }
  };

  const handleCreateWalkInGuest = async (event) => {
    event.preventDefault();
    if (!canManageGuests) return;
    if (!walkInForm.name.trim() || busy.current || !invitation) return;
    busy.current = true; setSaving(true); setError("");
    let stage = pendingWalkIn;
    try {
      if (!stage) {
        const payload = { guestName: walkInForm.name.trim(), phone: walkInForm.phone.trim(), tableNumber: walkInForm.table.trim(), guestGroup: walkInForm.group, sideType: walkInForm.side, seatCount: 1, note: "Walk-in desk" };
        const guest = normalizeGuest(server ? await guestService.createForInvitation(invitationId, payload) : { ...payload, id: createHostRecordId("walkin"), token: createHostRecordId("tok"), createdAt: new Date().toISOString() });
        if (!guest.id) throw new Error("The server did not confirm the guest. Refresh before retrying.");
        const nextGuests = [guest, ...guests.filter((item) => String(item.id) !== String(guest.id))];
        if (!server) saveManualGuests(nextGuests, invitationId, { throwOnError: true });
        stage = { guest, attendance: null }; setPendingWalkIn(stage); setGuests(nextGuests);
      }
      if (!stage.attendance) {
        const attendance = server ? await guestService.manualCheckIn(invitationId, stage.guest.id, "Walk-in desk") : localResult(stage.guest, "Walk-in Desk");
        if (!attendance?.id || !attendance?.guestId) throw new Error("Attendance was not confirmed. Refresh before retrying.");
        stage = { ...stage, attendance }; setPendingWalkIn(stage);
        applyCheckIn(attendance, stage.guest, false);
      }
      if (walkInForm.gift) await recordGiftItem(stage.guest.guestName, walkInForm.gift, walkInForm.currency, "Walk-in gift");
      if (server) await refreshCheckIns();
      else setSummary(localSummary([stage.guest, ...guests.filter((item) => String(item.id) !== String(stage.guest.id))], [stage.attendance, ...checkIns.filter((item) => String(item.guestId) !== String(stage.guest.id))]));
      setPendingWalkIn(null); setWalkInModalOpen(false); setWalkInForm(initialWalkIn());
      if (!stage.attendance.alreadyCheckedIn) triggerCelebration(stage.guest, stage.attendance);
      toast(`Guest and attendance saved: ${stage.guest.guestName}`);
    } catch (err) { setError(`${stage ? (stage.attendance ? "Guest and attendance saved. " : "Guest saved. Attendance not saved. Retry with this guest. ") : ""}${err.message || "Could not save walk-in"}`); }
    finally { busy.current = false; setSaving(false); }
  };

  const undoCheckIn = async (item) => {
    if (busy.current || !await feedback.confirm({ message: `Remove attendance for "${item.guestName}"?`, destructive: true })) return;
    busy.current = true; setSaving(true); setError("");
    try {
      if (server) await guestService.undoCheckIn(invitationId, item.guestId);
      const next = checkIns.filter((entry) => String(entry.guestId) !== String(item.guestId));
      if (!server) saveManualCheckIns(next, invitationId, { throwOnError: true });
      setCheckIns(next);
      if (server) await refreshCheckIns();
      else setSummary(localSummary(guests, next));
      toast("Attendance removed; gifts and guest registration are retained.");
    } catch (err) { setError(err); }
    finally { busy.current = false; setSaving(false); }
  };

  return { invitationId, persistenceMode: scope.mode, invitation, guests, summary, checkIns, token, setToken, note, setNote, tokenGiftAmount, setTokenGiftAmount, tokenGiftCurrency, setTokenGiftCurrency, search, setSearch: value => { setSearch(value); setRosterPage(0); }, statusFilter, setStatusFilter: value => { setStatusFilter(value); setRosterPage(0); }, rosterPage, setRosterPage, rosterMeta, loading, saving, error, failure, scanOutcome, setScanOutcome, performScan, celebrationData, celebrationGiftAmount, setCelebrationGiftAmount, celebrationGiftCurrency, setCelebrationGiftCurrency, celebrationGiftError, dismissCelebration, duplicateWarning, setDuplicateWarning, walkInModalOpen, setWalkInModalOpen, walkInForm, setWalkInForm, pendingWalkIn, load, scan, handleCameraScan, manual, handleSaveCelebrationAndClose, handleCreateWalkInGuest, undoCheckIn };
}
