import { useEffect, useRef, useState } from 'react';
import { Save, X, Plus, ChevronDown, CheckCircle2 } from 'lucide-react';
import { GuestSelectField } from './GuestSelectField';
import './GiftRecordForm.css';

export default function GiftRecordForm({ gifts, guestOptions, form, editingId, updateForm, submitGift, resetForm, isDuplicateGift, saving, t, lang }) {
  const formRef = useRef(null);
  const disclosureRef = useRef(null);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const en = lang === 'en';
  const label = (key, fallback) => t ? t(key) : fallback;
  useEffect(() => {
    if (editingId) {
      if (disclosureRef.current) disclosureRef.current.open = true;
      formRef.current?.scrollIntoView({ block: 'nearest' });
      formRef.current?.querySelector('input')?.focus({ preventScroll: true });
    }
  }, [editingId]);
  return <details className="gift-entry-disclosure" ref={disclosureRef} open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}><summary><Plus size={18} aria-hidden="true" /><span>{en ? 'Record a gift' : 'កត់ត្រាចំណងដៃ'}</span><ChevronDown size={17} aria-hidden="true" /></summary><form className="gift-record-form" ref={formRef} onSubmit={async event => { setSaved(false); if (await submitGift(event)) setSaved(true); }} aria-labelledby="gift-record-form-title">
    <div className="gift-record-form-heading"><h2 id="gift-record-form-title">{editingId ? (en ? 'Edit gift record' : 'កែប្រែកំណត់ត្រាចំណងដៃ') : (en ? 'Record a gift' : 'កត់ត្រាចំណងដៃ')}</h2><p>{en ? 'Add the contributor and amount to your private event ledger.' : 'បន្ថែមឈ្មោះអ្នកចូលរួម និងចំនួនទឹកប្រាក់ទៅបញ្ជីឯកជនរបស់កម្មវិធី។'}</p></div>
    <div className="gift-record-fields">
      <div className="gift-record-contributor"><span id="gift-contributor-label">{label('colName', 'Contributor name')} <span aria-hidden="true">*</span></span><GuestSelectField value={form.name} guestId={form.guestId} onChange={({name, guestId}) => { updateForm('name', name); updateForm('guestId', guestId); }} options={guestOptions} existingGifts={gifts.filter(gift => gift.id !== editingId)} placeholder={label('placeholderName', 'Search or enter a name')} ariaLabel={label('colName', 'Contributor name')} t={t} />{isDuplicateGift && <small role="status" className="wg-inline-error">{label('alreadyGiven', 'This guest already has a gift record.')}</small>}</div>
      <label>{label('colAmount', 'Amount')}<div className="gift-record-amount"><input aria-label={label('colAmount', 'Amount')} type="number" min="0" max="9999999999.99" step="0.01" required value={form.amount} onChange={e => updateForm('amount', e.target.value)} placeholder="0" /><select aria-label={en ? 'Gift currency' : 'រូបិយប័ណ្ណចំណងដៃ'} value={form.currency || 'USD'} onChange={e => updateForm('currency', e.target.value)}><option value="USD">USD</option><option value="KHR">KHR</option></select></div></label>
      <label>{label('colMethod', 'Payment method')}<select value={form.method} onChange={e => updateForm('method', e.target.value)}><option value="Bakong QR">Bakong QR</option><option value="ABA">ABA</option><option value="Cash">{en ? 'Cash' : 'សាច់ប្រាក់'}</option>{!['Bakong QR','ABA','Cash'].includes(form.method) && <option value={form.method}>{form.method}</option>}</select></label>
      <label>{label('colDate', 'Date')}<input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} /></label>
      <label className="gift-record-note">{label('colNote', 'Wishes / notes')}<input value={form.note} onChange={e => updateForm('note', e.target.value)} placeholder={label('placeholderNote', 'Add a note')} /></label>
      <div className="gift-record-actions"><button type="submit" disabled={!form.name.trim() || saving || isDuplicateGift}><Save size={16} aria-hidden="true" />{saving ? label('savingText', 'Saving…') : editingId ? label('saveBtn', 'Save') : label('addItemBtn', 'Record gift')}</button>{editingId && <button className="gift-record-cancel" type="button" disabled={saving} onClick={resetForm}><X size={16} aria-hidden="true" />{label('cancelBtn', 'Cancel')}</button>}</div>
    </div>
    {saved && !editingId && !form.name && !form.amount && <p className="gift-record-success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{en ? 'Gift saved to your event records.' : 'បានរក្សាទុកចំណងដៃក្នុងកំណត់ត្រាកម្មវិធី។'}</p>}
  </form></details>;
}
