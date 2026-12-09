import { useState } from 'react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { ResponsiveTable } from '@/shared/ui';
import { budgetCategoryLabel } from '../budgetCategories';
import { budgetMoney } from '../currencyTotals';
import BudgetItemForm from './BudgetItemForm';

export default function BudgetItemTable({ items, onUpdate, onDelete, saving, error }) {
  const en = useLanguageStore(state => state.lang) === 'en';
  const [editing, setEditing] = useState(null);
  const labels = en ? ['Category','Item','Currency','Estimated','Actual','Vendor','Notes','Actions'] : ['ប្រភេទ','មុខទំនិញ','រូបិយប័ណ្ណ','ប៉ាន់ប្រមាណ','ជាក់ស្តែង','អ្នកផ្គត់ផ្គង់','សម្គាល់','សកម្មភាព'];
  return <>
    <ResponsiveTable className="budget-table" containerClassName="budget-table-wrap" ariaLabel={en ? 'Budget items' : 'បញ្ជីចំណាយ'}>
      <thead><tr>{labels.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{items.map(item => <tr key={item.id}>
        <td data-label={labels[0]}>{budgetCategoryLabel(item.category,en)}</td>
        <td data-label={labels[1]}><strong>{item.itemName}</strong></td>
        <td data-label={labels[2]}>{item.currency || 'USD'}</td>
        <td data-label={labels[3]}>{budgetMoney(item.estimatedCost,item.currency)}</td>
        <td data-label={labels[4]}>{budgetMoney(item.actualCost,item.currency)}</td>
        <td data-label={labels[5]}>{item.vendorName || '?'}</td><td data-label={labels[6]}>{item.notes || '?'}</td>
        <td data-label={labels[7]}><div className="budget-row-actions"><button type="button" className="dash-btn" disabled={saving} onClick={() => setEditing(item)}>{en ? 'Edit' : 'កែប្រែ'}</button><button type="button" className="dash-btn budget-danger-btn" disabled={saving} onClick={() => onDelete(item.id)}>{en ? 'Delete' : 'លុប'}</button></div></td>
      </tr>)}</tbody>
    </ResponsiveTable>
    {editing && <BudgetItemForm key={editing.id} item={editing} saving={saving} error={error} onClose={() => setEditing(null)} onSubmit={payload => onUpdate(editing.id,payload)} />}
  </>;
}
