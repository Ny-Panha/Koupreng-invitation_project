import { useEffect,useId, useRef, useState } from 'react';
import { Save, Plus } from 'lucide-react';
import Modal from './Modal';
import { feedback } from '../feedback/feedback';
import { useUiCopy } from '../i18n/useUiCopy';
import './CrudDialog.css';

// A form contract on the canonical Modal, sharing its focus stack and inert handling.
// Mount a fresh instance for each record. Mutations must explicitly return true.
export default function CrudDialog({ title, subtitle, value, children, onSubmit, onClose,
  onAddAnother, saving = false, error, editing = false, size = 'lg', initialFocusRef }) {
  const copy = useUiCopy();
  const id = useId();
  const baseline = useRef(JSON.stringify(value));
  const firstField = useRef(null);
  const inFlight = useRef(false);
  const confirming = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const [refocus,setRefocus]=useState(false);
  const busy = saving || pending;
  useEffect(() => {
    if(!refocus || busy) return;
    const frame=requestAnimationFrame(() => {firstField.current?.focus();setRefocus(false);});
    return () => cancelAnimationFrame(frame);
  },[refocus,busy]);
  const close = async () => {
    if (busy || inFlight.current || confirming.current) return;
    if (baseline.current !== JSON.stringify(value)) {
      confirming.current = true;
      const discard = await feedback.confirm({
        title: copy('បោះបង់ការផ្លាស់ប្ដូរ?', 'Discard unsaved changes?'),
        message: copy('ព័ត៌មានដែលមិនទាន់រក្សាទុកនឹងត្រូវបាត់បង់។', 'Your changes have not been saved. Discard them and close this form?'),
        confirmText: copy('បោះបង់ការផ្លាស់ប្ដូរ', 'Discard changes'),
        cancelText: copy('បន្តកែប្រែ', 'Keep editing'),
        variant: 'warning',
      });
      confirming.current = false;
      if (!discard) return;
    }
    onClose();
  };
  const submit = async event => {
    event.preventDefault();
    if (busy || inFlight.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const another = (event.nativeEvent.submitter || document.activeElement)?.value === 'another';
    inFlight.current = true; setPending(true); setFailure('');
    try {
      const saved = await onSubmit(event, { addAnother: another });
      if (saved !== true) {
        setFailure(copy('មិនអាចរក្សាទុកបានទេ។ សូមពិនិត្យព័ត៌មាន ហើយសាកល្បងម្ដងទៀត។', 'Could not save. Review the details and try again.'));
        return;
      }
      if (another && onAddAnother) {
        const next = onAddAnother();
        baseline.current = JSON.stringify(next);
        // A disabled fieldset cannot take focus. Wait for the enabled commit.
        setRefocus(true);
      } else onClose();
    } catch (err) {
      setFailure(err.message || copy('មិនអាចរក្សាទុកបានទេ។ សូមសាកល្បងម្ដងទៀត។', 'Could not save. Please try again.'));
    } finally { inFlight.current = false; setPending(false); }
  };
  return <Modal isOpen title={title} subtitle={subtitle} size={size}
    className="workspace-dialog k-crud-dialog" onClose={close}
    closeOnBackdropClick={!busy} closeOnEscape={!busy}
    initialFocusRef={initialFocusRef || firstField}
    footer={<>
      <button type="button" className="k-crud-cancel" onClick={close} disabled={busy}>{copy('បោះបង់', 'Cancel')}</button>
      {!editing && onAddAnother && <button type="submit" form={id} value="another" disabled={busy} className="k-crud-another"><Plus size={17} aria-hidden="true" />{copy('រក្សាទុក និងបន្ថែមទៀត', 'Save & add another')}</button>}
      <button type="submit" form={id} value="save" disabled={busy} className="k-crud-save"><Save size={17} aria-hidden="true" />{busy ? copy('កំពុងរក្សាទុក…', 'Saving…') : copy('រក្សាទុក', 'Save')}</button>
    </>}>
    <form id={id} onSubmit={submit} aria-busy={busy} aria-label={title}
      ref={node => { firstField.current = node?.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])'); }}>
      {(error || failure) && <p className="k-crud-error" role="alert">{error || failure}</p>}
      <fieldset disabled={busy} className="k-crud-fields">{children}</fieldset>
    </form>
  </Modal>;
}
