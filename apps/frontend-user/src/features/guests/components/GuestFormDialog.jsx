import { useState } from 'react';
import FormField from '@/shared/ui/FormField';
import { CrudDialog } from '@/shared/ui';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { guestOptionLabel } from '../model/guestLabels';
import { SEND_STATUS } from '../model/guestConstants';

function initial(guest, groups, categories) {
  return { name: guest?.name || '', companionName: guest?.companionName || '', phone: guest?.phone || '',
    email: guest?.email || '', count: String(guest?.count || 1), group: guest?.group || groups[0]?.name || 'Groom Side',
    category: guest?.category || categories[0]?.name || 'Friend', seat: guest?.seat || '', note: guest?.note || '',
    sendStatus: guest?.sendStatus || SEND_STATUS.pending };
}
export default function GuestFormDialog({ guest, groups, categories, onSave, onClose, saving, error }) {
  const copy = useUiCopy();
  const lang = useLanguageStore(state => state.lang);
  const [form, setForm] = useState(() => initial(guest, groups, categories));
  const field = key => ({ value: form[key], onChange: event => setForm(current => ({ ...current, [key]: event.target.value })) });
  return <CrudDialog title={guest ? copy('កែប្រែព័ត៌មានភ្ញៀវ', 'Edit guest') : copy('បន្ថែមភ្ញៀវ', 'Add guest')}
    subtitle={copy('ព័ត៌មានភ្ញៀវត្រូវបានរក្សាទុកក្នុងកម្មវិធីនេះតែប៉ុណ្ណោះ។', 'Keep the guest details and reserved seats together for this event.')}
    value={form} onClose={onClose} editing={Boolean(guest)} saving={saving} error={error}
    onSubmit={() => onSave({ ...form, name: form.name.trim() }, guest?.id ?? null)}
    onAddAnother={() => { const next = { ...initial(null, groups, categories), group: form.group, category: form.category }; setForm(next); return next; }}>
    <FormField className="k-crud-wide" label={copy('ឈ្មោះភ្ញៀវ', 'Guest name')} required><input {...field('name')} required pattern=".*\S.*" maxLength={255} autoComplete="name" /></FormField>
    <label>{copy('ឈ្មោះអ្នករួមដំណើរ', 'Companion name')}<input {...field('companionName')} maxLength={255} /></label>
    <FormField label={copy('ចំនួនកៅអី', 'Reserved seats')} required helperText={copy('រួមទាំងអ្នករួមដំណើរ', 'Include companions in this number.')}>
      <input {...field('count')} type="number" min="1" step="1" />
    </FormField>
    <label>{copy('ក្រុមភ្ញៀវ', 'Guest group')}<select {...field('group')}>{!groups.some(item => item.name === form.group) && <option value={form.group}>{guestOptionLabel(form.group, lang)}</option>}{groups.map(item => <option key={item.id} value={item.name}>{guestOptionLabel(item.name, lang)}</option>)}</select></label>
    <label>{copy('ប្រភេទភ្ញៀវ', 'Category')}<select {...field('category')}>{!categories.some(item => item.name === form.category) && <option value={form.category}>{guestOptionLabel(form.category, lang)}</option>}{categories.map(item => <option key={item.id} value={item.name}>{guestOptionLabel(item.name, lang)}</option>)}</select></label>
    <label>{copy('លេខទូរស័ព្ទ', 'Phone number')}<input {...field('phone')} type="tel" autoComplete="tel" /></label>
    <label>{copy('អ៊ីមែល', 'Email')}<input {...field('email')} type="email" autoComplete="email" /></label>
    <label className="k-crud-wide">{copy('កំណត់ចំណាំ', 'Notes')}<textarea {...field('note')} /></label>
  </CrudDialog>;
}
