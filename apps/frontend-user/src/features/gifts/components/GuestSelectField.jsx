import SearchableSelect from '@/shared/ui/SearchableSelect';
import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { getGuestLabel } from './guestLabels';

export function GuestSelectField({ value, guestId, onChange, options = [], placeholder, existingGifts = [], ariaLabel }) {
  const copy = useUiCopy();
  return <SearchableSelect required label={ariaLabel || copy('ឈ្មោះអ្នកចូលរួម', 'Contributor name')} placeholder={placeholder}
    value={guestId == null ? value : String(guestId)}
    options={options.map(guest => ({ value: String(guest.id), label: getGuestLabel(guest, options),
      description: existingGifts.some(gift => gift.guestId != null && String(gift.guestId) === String(guest.id)) ? copy('មានកំណត់ត្រាចំណងដៃរួចហើយ', 'Gift already recorded') : undefined }))}
    onChange={id => { const guest = options.find(item => String(item.id) === id); if (guest) onChange({ name: guest.name, guestId: guest.id }); }}
    onInputChange={name => onChange({ name, guestId: null })}
    onCreate={name => onChange({ name, guestId: null })} />;
}
export default GuestSelectField;
