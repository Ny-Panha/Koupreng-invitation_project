import { useMemo, useState } from 'react';
import RecordSummary from '@/shared/ui/RecordSummary';
import { cambodiaDay } from '@/shared/charts/chartFormat';
import { addMoney } from '@/shared/utils/money';
import { buildFinancialReport } from '@/features/reports/model/financialReport';

export default function GiftVisualizations({ gifts, lang }) {
  const en = lang === 'en';
  const [currency, setCurrency] = useState('USD');
  const [view, setView] = useState('method');
  const report = useMemo(() => buildFinancialReport({ gifts }), [gifts]);
  const records = report.incomeRows.filter(row => row.currency === currency);
  const groups = new Map();
  let undated = 0;
  for (const row of records) {
    const key = view === 'date' ? cambodiaDay(row.date) : row.method;
    if (!key) { undated += 1; continue; }
    groups.set(key, addMoney(groups.get(key) || 0, row.amount));
  }
  const rows = [...groups].map(([key, value]) => ({ key, label: key, value }))
    .sort((a,b) => view === 'date' ? a.key.localeCompare(b.key) : b.value-a.value);
  return <RecordSummary title={en ? `${currency} · Gift contributions` : `${currency} · ចំណងដៃ`} currency={currency}
    kind={view === 'date' ? 'line' : 'bar'} rows={rows}
    description={en ? 'Recognized owner-recorded contributions. Payment methods follow the financial report; this is separate from subscription payments.' : 'ចំណងដៃដែលម្ចាស់បានកត់ត្រា និងទទួលស្គាល់។ វិធីទូទាត់តាមរបាយការណ៍ហិរញ្ញវត្ថុ ដាច់ដោយឡែកពីការទូទាត់កញ្ចប់។'}
    actions={<div className="kp-chart-controls"><label>{en ? 'Chart currency' : 'រូបិយប័ណ្ណក្រាហ្វ'}<select value={currency} onChange={event => setCurrency(event.target.value)}><option>USD</option><option>KHR</option></select></label><label>{en ? 'Group by' : 'ដាក់ក្រុមតាម'}<select value={view} onChange={event => setView(event.target.value)}><option value="method">{en ? 'Payment method' : 'វិធីទូទាត់'}</option><option value="date">{en ? 'Recorded date' : 'ថ្ងៃកត់ត្រា'}</option></select></label></div>}
    summary={view === 'date' && undated ? (en ? `${undated} undated records are excluded from the timeline.` : `កំណត់ត្រាគ្មានកាលបរិច្ឆេទ ${undated} មិនរាប់ក្នុងក្រាហ្វពេលវេលា។`) : undefined} />;
}
