// UI guidance mirrors the existing publish fields; the backend remains authoritative.
export function publishReadiness(form, eventType = 'WEDDING') {
  const couple = ['WEDDING', 'ENGAGEMENT'].includes(eventType);
  const fields = [
    ['title', 'title', 'eventInfo', 'Event title', 'ចំណងជើងកម្មវិធី', 'Enter the invitation title.', 'សូមបញ្ចូលចំណងជើងសំបុត្រ។'],
    ...(couple ? [
      ['groomName', 'groom', 'eventInfo', 'First host', 'ម្ចាស់កម្មវិធីទីមួយ', eventType === 'WEDDING' ? 'Enter the groom’s name.' : 'Enter the first host’s name.', eventType === 'WEDDING' ? 'សូមបញ្ចូលឈ្មោះកូនកំលោះ។' : 'សូមបញ្ចូលឈ្មោះម្ចាស់កម្មវិធីទីមួយ។'],
      ['brideName', 'bride', 'eventInfo', 'Partner', 'ដៃគូ', eventType === 'WEDDING' ? 'Enter the bride’s name.' : 'Enter the partner’s name.', eventType === 'WEDDING' ? 'សូមបញ្ចូលឈ្មោះកូនក្រមុំ។' : 'សូមបញ្ចូលឈ្មោះដៃគូ។'],
    ] : [['hostName', 'groom', 'eventInfo', 'Host', 'ម្ចាស់កម្មវិធី', 'Enter the host’s name.', 'សូមបញ្ចូលឈ្មោះម្ចាស់កម្មវិធី។']]),
    ['eventDate', 'date', 'eventInfo', 'Event date', 'កាលបរិច្ឆេទ', 'Choose the event date.', 'សូមជ្រើសកាលបរិច្ឆេទកម្មវិធី។'],
    ['eventTime', 'time', 'eventInfo', 'Event time', 'ម៉ោងកម្មវិធី', 'Choose the event time.', 'សូមជ្រើសម៉ោងកម្មវិធី។'],
    ['venueName', 'venueName', 'venue', 'Venue name', 'ឈ្មោះទីកន្លែង', 'Enter the venue name.', 'សូមបញ្ចូលឈ្មោះទីកន្លែង។'],
    ['venueAddress', 'venueAddress', 'venue', 'Venue address', 'អាសយដ្ឋានទីកន្លែង', 'Enter the venue address before publishing.', 'សូមបញ្ចូលអាសយដ្ឋានទីកន្លែងមុនពេលផ្សព្វផ្សាយ។'],
  ];
  const base = fields.map(([key, field, section, en, km, errorEn, errorKm]) => ({ key, field, section, en, km, errorEn, errorKm,
    complete: Boolean(String(form[key] || (key === 'hostName' ? form.groomName : '') || '').trim()) }));
  if (form?.visibility === 'PASSWORD_PROTECTED') {
    const hasPassword = Boolean(form.hasSavedPassword || String(form.accessPassword || '').trim());
    base.push({
      key: 'accessPassword',
      field: 'accessPassword',
      section: 'publishing',
      en: 'Access password',
      km: 'ពាក្យសម្ងាត់ការពារធៀបអញ្ជើញ',
      complete: hasPassword,
    });
  }
  return base;
}
