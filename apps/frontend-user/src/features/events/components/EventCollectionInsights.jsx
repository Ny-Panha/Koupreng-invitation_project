import DataChart from '@/shared/charts/DataChart';
import { useState } from 'react';

export default function EventCollectionInsights({ events, en, status, onStatus }) {
  const [open,setOpen]=useState(false);
  if (!events.length) return null;
  const labels = { DRAFT: en ? 'Draft' : 'ព្រាង', PUBLISHED: en ? 'Published' : 'បានផ្សព្វផ្សាយ', UNPUBLISHED: en ? 'Unpublished' : 'ផ្អាកផ្សព្វផ្សាយ', ARCHIVED: en ? 'Archived' : 'បានទុកក្នុងបណ្ណសារ' };
  const counts = new Map();
  for (const event of events) {
    const key = Object.hasOwn(labels,event.status) ? event.status : 'UNKNOWN';
    counts.set(key,(counts.get(key) || 0)+1);
  }
  const rows = [...counts].map(([key,value]) => ({key,value,label:labels[key] || (en ? 'Unknown status' : 'មិនស្គាល់ស្ថានភាព'),selectable:key !== 'UNKNOWN'}));
  return <details className="event-collection-insights" onToggle={event => setOpen(event.currentTarget.open)}><summary><span>{en ? 'Collection overview' : 'ទិដ្ឋភាពកម្មវិធីទាំងអស់'}</span><span>{events.length.toLocaleString(en ? 'en-US' : 'km-KH')} {en ? 'available events' : 'កម្មវិធីដែលអាចចូលបាន'}</span></summary>
    {open && <DataChart title={en ? 'Events by publication status' : 'កម្មវិធីតាមស្ថានភាពផ្សព្វផ្សាយ'}
      description={en ? 'All events currently loaded for this account, including shared access. Select a bar or data row to filter the collection.' : 'កម្មវិធីទាំងអស់ដែលបានផ្ទុកសម្រាប់គណនីនេះ រួមទាំងកម្មវិធីដែលបានចែករំលែក។ ជ្រើសរបារ ឬជួរទិន្នន័យដើម្បីត្រងបញ្ជី។'}
      rows={rows} selectedKey={status || undefined} onSelect={key => onStatus(status === key ? '' : key)} />}
  </details>;
}
