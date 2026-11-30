import DataChart from '@/shared/charts/DataChart';

export default function ReportVisualizations({report,currency,lang,kind='all'}) {
  const en=lang === 'en';
  const currencies=(currency ? [currency] : ['USD','KHR']).filter(code => report.incomeRows.some(row => row.currency === code) || report.expenseRows.some(row => row.currency === code));
  return <div className="report-visualizations reports-screen-only">{currencies.map(code => <DataChart key={code} currency={code}
    title={en ? `${code} · Event financial result` : `${code} · លទ្ធផលហិរញ្ញវត្ថុកម្មវិធី`}
    description={en ? 'Recognized gift income and recorded expenses in the selected report scope. No currency conversion.' : 'ចំណូលចំណងដៃដែលទទួលស្គាល់ និងចំណាយកត់ត្រាតាមជម្រើសរបាយការណ៍។ មិនប្ដូររូបិយប័ណ្ណទេ។'}
    rows={[{key:'income',label:en?'Recognized income':'ចំណូលទទួលស្គាល់',value:report.totalIncome[code]},
      {key:'expenses',label:en?'Recorded expenses':'ចំណាយកត់ត្រា',value:report.totalExpenses[code],tone:'gold'},
      {key:'net',label:report.netBalance[code]<0 ? (en?'Event deficit':'ឱនភាពកម្មវិធី') : report.netBalance[code]>0 ? (en?'Event surplus':'អតិរេកកម្មវិធី') : (en?'Balanced':'សមតុល្យ'),value:report.netBalance[code],tone:report.netBalance[code]<0?'danger':'info'}].filter(row => kind === 'all' || row.key === kind)} />)}</div>;
}
