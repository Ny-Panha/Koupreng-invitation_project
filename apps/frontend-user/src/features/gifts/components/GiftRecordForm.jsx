import { CrudDialog } from '@/shared/ui';
import toast from '@/shared/ui/toast';
import { GuestSelectField } from './GuestSelectField';
import { formatGiftMethod } from './giftMethodDisplay';
import './GiftRecordForm.css';

export default function GiftRecordForm({ gifts, guestOptions, form, editingId, updateForm, submitGift, resetForm, isDuplicateGift, saving, error, t, lang }) {
  const en = lang === 'en';
  const label = (key, fallback) => t ? t(key) : fallback;
  return <CrudDialog title={editingId ? (en ? 'Edit gift record' : 'កែប្រែកំណត់ត្រាចំណងដៃ') : (en ? 'Record a gift' : 'កត់ត្រាចំណងដៃ')}
    subtitle={en ? 'Enter gift amount, currency, and payment method.' : 'បញ្ចូលចំនួនប្រាក់ រូបិយប័ណ្ណ និងវិធីបង់ប្រាក់។'}
    value={form} onClose={resetForm} editing={Boolean(editingId)} saving={saving} error={error}
    onSubmit={async event => { if (isDuplicateGift) return false; const saved = await submitGift(event); if (saved) toast.success(en ? 'Gift record saved' : 'បានរក្សាទុកកំណត់ត្រាចំណងដៃ'); return saved; }}
    onAddAnother={() => { const next = { ...form, name: '', guestId: null, amount: '', note: '' }; Object.entries(next).forEach(([key,value]) => updateForm(key,value)); return next; }}>

      <div className="k-crud-field k-crud-wide"><span id="gift-contributor-label">{label('colName', 'Contributor name')} <span aria-hidden="true">*</span></span><GuestSelectField value={form.name} guestId={form.guestId} onChange={({name, guestId}) => { updateForm('name', name); updateForm('guestId', guestId); }} options={guestOptions} existingGifts={gifts.filter(gift => gift.id !== editingId)} placeholder={label('placeholderName', 'Search or enter a name')} ariaLabel={label('colName', 'Contributor name')} t={t} />{isDuplicateGift && <small role="status" className="wg-inline-error">{label('alreadyGiven', 'This guest already has a gift record.')}</small>}</div>
      <label>{label('colAmount', 'Amount')}<div className="gift-record-amount"><input aria-label={label('colAmount', 'Amount')} type="number" min="0" max="9999999999.99" step="0.01" required value={form.amount} onChange={e => updateForm('amount', e.target.value)} placeholder="0" /><select aria-label={en ? 'Gift currency' : 'រូបិយប័ណ្ណចំណងដៃ'} value={form.currency || 'USD'} onChange={e => updateForm('currency', e.target.value)}><option value="USD">USD</option><option value="KHR">KHR</option></select></div></label>
      <label>{label('colMethod', 'Payment method')}<select value={form.method} onChange={e => updateForm('method', e.target.value)}><option value="Bakong QR">Bakong QR</option><option value="ABA">ABA</option><option value="Cash">{en ? 'Cash' : 'សាច់ប្រាក់'}</option>{form.method && !['Bakong QR','ABA','Cash'].includes(form.method) && <option value={form.method}>{formatGiftMethod(form.method, lang)}</option>}</select></label>
      <label>{label('colDate', 'Date')}<input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} /></label>
      <label className="k-crud-wide">{label('colNote', 'Wishes / notes')}<input value={form.note} onChange={e => updateForm('note', e.target.value)} placeholder={label('placeholderNote', 'Add a note')} /></label>
  </CrudDialog>;
}
