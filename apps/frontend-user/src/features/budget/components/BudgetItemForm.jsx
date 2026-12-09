import { useState } from "react";
import { CrudDialog } from "@/shared/ui";
import { Plus } from "lucide-react";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { BUDGET_CATEGORIES } from "../budgetCategories";

const initialForm = {
  category: "OTHER",
  currency: "USD",
  itemName: "",
  estimatedCost: "",
  actualCost: "",
  vendorName: "",
  notes: "",
};

function toPayload(form) {
  return {
    ...form,
    estimatedCost: form.estimatedCost === "" ? 0 : Number(form.estimatedCost),
    actualCost: form.actualCost === "" ? 0 : Number(form.actualCost),
  };
}

export default function BudgetItemForm({ onSubmit, saving, item, onClose, error }) {
  const isEn = useLanguageStore((state) => state.lang) === "en";
  const [form, setForm] = useState(() => item ? { ...initialForm, ...item } : initialForm);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const [open, setOpen] = useState(Boolean(item));
  const close = () => { setOpen(false); setForm(initialForm); onClose?.(); };
  return <>
    {!item && <button type="button" className="workspace-button primary" onClick={() => setOpen(true)} disabled={saving}><Plus size={18} aria-hidden="true" />{isEn ? 'Add budget item' : 'បន្ថែមមុខទំនិញចំណាយ'}</button>}
    {open && <CrudDialog title={item ? (isEn ? 'Edit budget item' : 'កែប្រែមុខទំនិញចំណាយ') : (isEn ? 'Add budget item' : 'បន្ថែមមុខទំនិញចំណាយ')}
      value={form} saving={saving} editing={Boolean(item)} error={error} onClose={close}
      onSubmit={() => onSubmit(toPayload(form))}
      onAddAnother={() => { const next = { ...initialForm, category: form.category, currency: form.currency }; setForm(next); return next; }}>
      <div className="budget-form-grid k-crud-wide">
        <label>
          {isEn ? "Category" : "ប្រភេទចំណាយ"}
          <select value={form.category} onChange={(event) => update("category", event.target.value)}>
            {BUDGET_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {isEn ? category.labelEn : category.labelKm}
              </option>
            ))}
          </select>
        </label>
        <label>
          {isEn ? "Currency" : "រូបិយប័ណ្ណ"}
          <select value={form.currency} onChange={(event) => update("currency", event.target.value)}>
            <option value="USD">USD ($)</option>
            <option value="KHR">KHR (៛)</option>
          </select>
        </label>
        <label>
          {isEn ? "Item name" : "ឈ្មោះមុខទំនិញ"}
          <input
            value={form.itemName}
            onChange={(event) => update("itemName", event.target.value)}
            placeholder={isEn ? "e.g. Venue deposit" : "ឧ. ប្រាក់កក់ទីតាំង"}
            required
          />
        </label>
        <label>
          {isEn ? "Estimated cost" : "ប៉ាន់ប្រមាណ"}
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.estimatedCost}
            onChange={(event) => update("estimatedCost", event.target.value)}
            placeholder="0.00"
          />
        </label>
        <label>
          {isEn ? "Actual cost" : "ចំណាយជាក់ស្តែង"}
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.actualCost}
            onChange={(event) => update("actualCost", event.target.value)}
            placeholder="0.00"
          />
        </label>
        <label>
          {isEn ? "Vendor" : "អ្នកផ្គត់ផ្គង់/ហាង"}
          <input
            value={form.vendorName}
            onChange={(event) => update("vendorName", event.target.value)}
            placeholder={isEn ? "e.g. Himawari Hotel" : "ឧ. សណ្ឋាគារ ហ៊ីម៉ាវ៉ារី"}
          />
        </label>
        <label>
          {isEn ? "Notes" : "កំណត់សម្គាល់"}
          <input
            value={form.notes}
            onChange={(event) => update("notes", event.target.value)}
            placeholder={isEn ? "e.g. 50% deposit paid" : "ឧ. បង់ប្រាក់កក់ ៥០%"}
          />
        </label>
      </div>
    </CrudDialog>}
  </>;
}
