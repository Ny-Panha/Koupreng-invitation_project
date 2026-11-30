import Modal from "./Modal";
import LoadingButton from "./LoadingButton";
import "./ConfirmDialog.css";
import { useUiCopy } from "../i18n/useUiCopy";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CircleHelp, Trash2 } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  cancelLabel,
  confirmLabel,
  isDestructive = false,
  isLoading = false,
  error,
  variant = 'confirmation',
  className = "",
}) {
  const copy = useUiCopy();
  const reducedMotion = useReducedMotion();
  const cancelRef = useRef(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const busy = isLoading || pending;
  const Icon = isDestructive ? Trash2 : variant === 'warning' ? AlertTriangle : CircleHelp;
  const confirm = async () => {
    if (submitting.current || busy) return;
    submitting.current = true;
    setFailure('');
    setPending(true);
    try { await onConfirm?.(); }
    catch (error) { setFailure(error.message || copy('សកម្មភាពមិនបានសម្រេចទេ។ សូមសាកល្បងម្ដងទៀត។', 'The action failed. Please try again.')); }
    finally { submitting.current = false; setPending(false); }
  };
  const cleanCancel = String(cancelLabel ?? copy("បោះបង់", "Cancel")).replace(/^[✕xX]\s*/, "");
  const cleanConfirm = String(confirmLabel ?? copy("បញ្ជាក់", "Confirm")).replace(/^[✓✔]\s*/, "");
  const detail = message === undefined ? copy("តើអ្នកពិតជាចង់បន្តសកម្មភាពនេះមែនទេ?", "Are you sure you want to proceed with this action?") : message;

  return (
    <Modal
      isOpen={isOpen}
      onClose={busy ? undefined : onClose}
      title={title ?? copy("បញ្ជាក់សកម្មភាព", "Confirm Action")}
      size="sm"
      className={`k-confirm-dialog k-confirm-${isDestructive ? 'destructive' : variant} ${className}`.trim()}
      closeOnBackdropClick={!busy}
      closeOnEscape={!busy}
      initialFocusRef={cancelRef}
    >
      <div className="k-confirm-body">
        <motion.div className="k-confirm-emblem" aria-hidden="true"
          initial={reducedMotion ? false : { opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: .2, ease: [.16, 1, .3, 1] }}><Icon size={28} strokeWidth={1.5} /></motion.div>
        {detail && <p className="k-confirm-message">{detail}</p>}
        {(error || failure) && <p className="k-confirm-message" role="alert">{error || failure}</p>}
        <div className="k-confirm-actions">
          <button
            type="button"
            ref={cancelRef}
            className="k-btn k-confirm-btn k-confirm-btn-cancel k-btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            <span className="k-confirm-icon" aria-hidden="true">✕</span>
            <span>{cleanCancel}</span>
          </button>
          <LoadingButton
            type="button"
            className={`k-btn k-confirm-btn ${
              isDestructive
                ? "k-btn-danger k-confirm-btn-danger"
                : "k-btn-primary k-confirm-btn-primary"
            }`}
            onClick={confirm}
            isLoading={busy}
          >
            {!busy && <span className="k-confirm-icon" aria-hidden="true">✓</span>}
            <span>{cleanConfirm}</span>
          </LoadingButton>
        </div>
      </div>
    </Modal>
  );
}
