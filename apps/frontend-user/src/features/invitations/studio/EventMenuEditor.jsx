import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Search, Trash2, UtensilsCrossed, Check } from 'lucide-react';
import { generateSecureUuid } from '@/shared/utils/uuid';
import {
  DIETARY_LABELS,
  MENU_CATEGORIES,
  MENU_MEAL_PERIODS,
  WEDDING_MENU_DAYS,
  weddingMenuDay,
  normalizeEventMenu,
} from '../../templates/shared/menu/menuModel';
import {
  FOOD_ICON_CATALOG,
  FOOD_ICON_CATEGORIES,
  getFoodIconMeta,
} from '../../templates/shared/menu/foodIconCatalog';
import { FoodDrinkIcon } from '../../templates/shared/menu/foodIcons';
import { mediaService } from '../api/mediaApi';
import { feedback } from '@/shared/feedback/feedback';
import './EventMenuEditor.css';

const createEmptyItem = () => ({
  id: generateSecureUuid(),
  category: 'cambodian',
  mealPeriod: 'all',
  iconKey: 'fish-amok',
  nameKm: '',
  nameEn: '',
  descriptionKm: '',
  descriptionEn: '',
  allergens: '',
  imageUrl: '',
  dietaryTags: [],
  enabled: true,
});

export default function EventMenuEditor({ value, onChange, english, invitationId, wedding = true }) {
  const menu = useMemo(() => normalizeEventMenu(value), [value]);
  const [pickerItemId, setPickerItemId] = useState(null);
  const [iconQuery, setIconQuery] = useState('');
  const [iconCategory, setIconCategory] = useState('all');
  const [uploading, setUploading] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const currentMenu = useRef(menu);
  useEffect(() => { currentMenu.current = menu; }, [menu]);

  const canUploadPhoto = /^[1-9]\d*$/.test(String(invitationId || ''));
  const copy = (km, en) => (english ? en : km);

  const commit = (patch) => {
    onChange({ ...menu, ...patch });
  };

  const updateItem = (itemId, patch) => {
    commit({
      items: menu.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    });
  };

  async function uploadItemPhoto(event, itemId) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !canUploadPhoto || uploading) return;
    setUploading({ id: itemId, progress: 0 });
    setUploadError('');
    try {
      const result = await mediaService.uploadMenuImage(invitationId, file, progress => {
        if (progress.total) setUploading({ id: itemId, progress: Math.round(progress.loaded / progress.total * 100) });
      });
      if (!result?.fileUrl) throw new Error(copy('មិនអាចបង្ហោះរូបភាពបានទេ។', 'The photo could not be uploaded.'));
      onChange({ ...currentMenu.current, items: currentMenu.current.items.map(item => item.id === itemId ? { ...item, imageUrl: result.fileUrl } : item) });
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setUploading(null);
    }
  }

  const moveItem = (index, delta) => {
    const next = [...menu.items];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    commit({ items: next });
  };

  const removeItem = async (itemId) => {
    const ok = await feedback.confirm({
      message: copy('លុបមុខម្ហូបនេះពីបញ្ជីឬ?', 'Remove this menu item?'),
      destructive: true,
    });
    if (!ok) return;
    if (pickerItemId === itemId) setPickerItemId(null);
    commit({ items: menu.items.filter((item) => item.id !== itemId) });
  };

  const toggleDietaryTag = (item, tagId) => {
    const current = item.dietaryTags || [];
    const next = current.includes(tagId)
      ? current.filter((t) => t !== tagId)
      : [...current, tagId].slice(0, 6);
    updateItem(item.id, { dietaryTags: next });
  };

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    return FOOD_ICON_CATALOG.filter((icon) => {
      if (iconCategory !== 'all' && icon.category !== iconCategory) return false;
      if (!q) return true;
      return (
        icon.en.toLowerCase().includes(q)
        || icon.km.toLowerCase().includes(q)
        || icon.id.toLowerCase().includes(q)
      );
    });
  }, [iconQuery, iconCategory]);

  const applySampleStarter = () => {
    const starter = [
      { id: generateSecureUuid(), category: 'welcome-drinks', iconKey: 'fresh-coconut', nameKm: 'ទឹកដូងខ្ចីស្រស់', nameEn: 'Fresh Young Coconut', descriptionKm: '', descriptionEn: '', dietaryTags: ['vegetarian'], enabled: true },
      { id: generateSecureUuid(), category: 'appetizers', iconKey: 'fresh-spring-rolls', nameKm: 'ណែមស្រស់ពិសេស', nameEn: 'Fresh Khmer Spring Rolls', descriptionKm: '', descriptionEn: '', dietaryTags: [], enabled: true },
      { id: generateSecureUuid(), category: 'cambodian', iconKey: 'fish-amok', nameKm: 'អាម៉ុកត្រីប្រពៃណី', nameEn: 'Traditional Fish Amok', descriptionKm: '', descriptionEn: '', dietaryTags: ['seafood', 'signature'], enabled: true },
      { id: generateSecureUuid(), category: 'main-courses', iconKey: 'lok-lak', nameKm: 'ឡុកឡាក់សាច់គោ', nameEn: 'Beef Lok Lak', descriptionKm: '', descriptionEn: '', dietaryTags: [], enabled: true },
      { id: generateSecureUuid(), category: 'desserts', iconKey: 'mango-sticky-rice', nameKm: 'បាយដំណើបស្វាយទុំ', nameEn: 'Mango Sticky Rice', descriptionKm: '', descriptionEn: '', dietaryTags: ['vegetarian'], enabled: true },
    ];
    commit({ enabled: true, items: [...menu.items, ...starter] });
  };

  return (
    <section className="pe-section-card studio-menu-editor" aria-label={copy('បញ្ជីមុខម្ហូប និងភេសជ្ជៈ', 'Food & drink menu')}>
      <div className="studio-menu-header">
        <div className="studio-menu-toggle-row">
          <label className="pe-label studio-inline-check">
            <input
              type="checkbox"
              checked={menu.enabled}
              onChange={(e) => commit({ enabled: e.target.checked })}
            />
            <span>{copy('បង្ហាញបញ្ជីមុខម្ហូបនៅលើធៀបអញ្ជើញ (នៅខាងលើ RSVP)', 'Show menu section on invitation (above RSVP)')}</span>
          </label>
        </div>
        {menu.enabled && (
          <div className="studio-menu-subtoggles">
            <label className="pe-label studio-inline-check">
              <input
                type="checkbox"
                checked={menu.showDescriptions}
                onChange={(e) => commit({ showDescriptions: e.target.checked })}
              />
              <span>{copy('បង្ហាញការពិពណ៌នាមុខម្ហូប', 'Show dish descriptions')}</span>
            </label>
            <label className="pe-label studio-inline-check">
              <input
                type="checkbox"
                checked={menu.showDietaryTags}
                onChange={(e) => commit({ showDietaryTags: e.target.checked })}
              />
              <span>{copy('បង្ហាញស្លាករបបអាហារ', 'Show dietary labels')}</span>
            </label>
            <label className="pe-label studio-inline-check">
              <input
                type="checkbox"
                checked={menu.allowMealPreference}
                onChange={(e) => commit({ allowMealPreference: e.target.checked })}
              />
              <span>{copy('អនុញ្ញាតឱ្យភ្ញៀវជ្រើសជម្រើសអាហារក្នុង RSVP', 'Let guests note meal preference in RSVP')}</span>
            </label>
          </div>
        )}
      </div>

      {menu.enabled && (
        <>
          <div className="pe-grid-2">
            <label className="pe-label">
              {copy('ចំណងជើងបញ្ជីមុខម្ហូប (ខ្មែរ)', 'Menu heading (Khmer)')}
              <input
                type="text"
                className="pe-input"
                maxLength={150}
                value={menu.titleKm}
                onChange={(e) => commit({ titleKm: e.target.value })}
              />
            </label>
            <label className="pe-label">
              {copy('ចំណងជើងបញ្ជីមុខម្ហូប (អង់គ្លេស)', 'Menu heading (English)')}
              <input
                type="text"
                className="pe-input"
                maxLength={150}
                value={menu.titleEn}
                onChange={(e) => commit({ titleEn: e.target.value })}
              />
            </label>
          </div>

          <div className="studio-menu-toolbar">
            <button
              type="button"
              className="pe-btn-upload-action"
              onClick={() => {
                const nextItem = createEmptyItem();
                commit({ items: [...menu.items, nextItem] });
              }}
              disabled={menu.items.length >= 80}
            >
              <Plus size={16} aria-hidden="true" />
              <span>{copy('បន្ថែមមុខម្ហូប', 'Add menu item')}</span>
            </button>

            {menu.items.length === 0 && (
              <button
                type="button"
                className="workspace-button"
                onClick={applySampleStarter}
              >
                <UtensilsCrossed size={15} aria-hidden="true" />
                <span>{copy('បញ្ចូលមុខម្ហូបខ្មែរគំរូ', 'Insert Khmer banquet starter')}</span>
              </button>
            )}
          </div>

          {menu.items.length === 0 ? (
            <div className="studio-menu-empty">
              <UtensilsCrossed size={24} aria-hidden="true" />
              <p>
                {copy(
                  'មិនទាន់មានមុខម្ហូបនៅឡើយទេ។ បន្ថែមមុខម្ហូបដើម្បីបង្ហាញលើធៀបអញ្ជើញ និង Event Welcome QR។',
                  'No menu items yet. Add dishes or drinks to display on your invitation and Event Welcome QR.'
                )}
              </p>
            </div>
          ) : (
            <div className="studio-menu-items">
              {menu.items.map((item, idx) => {
                const iconMeta = getFoodIconMeta(item.iconKey);
                const pickerOpen = pickerItemId === item.id;
                return (
                  <fieldset key={item.id} className="studio-menu-item-card" data-studio-item-id={item.id}>
                    <legend>
                      {copy('មុខម្ហូបទី ', 'Item ')}{idx + 1}
                    </legend>
                    <div className="studio-menu-item-top">
                      <button
                        type="button"
                        className="studio-menu-icon-trigger"
                        onClick={() => setPickerItemId(pickerOpen ? null : item.id)}
                        aria-expanded={pickerOpen}
                        title={copy('ជ្រើសរូបសញ្ញាម្ហូប', 'Choose dish or drink icon')}
                      >
                        <span className="studio-menu-icon-preview">
                          <FoodDrinkIcon iconKey={item.iconKey} size={22} />
                        </span>
                        <span className="studio-menu-icon-name">
                          {english ? iconMeta.en : iconMeta.km}
                        </span>
                      </button>

                      <label className="pe-label studio-menu-category-select">
                        <span>{copy('ប្រភេទ', 'Category')}</span>
                        <select
                          className="pe-input"
                          value={item.category}
                          onChange={(e) => updateItem(item.id, { category: e.target.value })}
                        >
                          {MENU_CATEGORIES.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {english ? cat.en : cat.km}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="pe-label studio-menu-category-select">
                        <span>{wedding ? copy('ថ្ងៃនៃកម្មវិធី', 'Wedding day') : copy('ពេលអាហារ', 'Meal period')}</span>
                        <select
                          className="pe-input"
                          value={wedding ? weddingMenuDay(item) : item.mealPeriod || 'all'}
                          onChange={(e) => updateItem(item.id, wedding ? { day: e.target.value } : { mealPeriod: e.target.value })}
                        >
                          {(wedding ? [...WEDDING_MENU_DAYS, { id: 'all', km: 'ទាំងពីរថ្ងៃ', en: 'Both days' }] : MENU_MEAL_PERIODS).map((period) => (
                            <option key={period.id} value={period.id}>
                              {english ? period.en : period.km}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="studio-menu-item-actions">
                        <button
                          type="button"
                          className="studio-icon-btn"
                          disabled={idx === 0}
                          aria-label={copy('រំកិលឡើង', 'Move up')}
                          onClick={() => moveItem(idx, -1)}
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-btn"
                          disabled={idx === menu.items.length - 1}
                          aria-label={copy('រំកិលចុះ', 'Move down')}
                          onClick={() => moveItem(idx, 1)}
                        >
                          <ArrowDown size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="studio-icon-btn studio-icon-btn--danger"
                          aria-label={copy('លុបមុខម្ហូប', 'Remove item')}
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {pickerOpen && (
                      <div className="studio-icon-picker" role="region" aria-label={copy('ជ្រើសរូបសញ្ញាម្ហូប និងភេសជ្ជៈ', 'Food & drink icon picker')}>
                        <div className="studio-icon-picker-bar">
                          <label className="studio-icon-search">
                            <Search size={14} aria-hidden="true" />
                            <input
                              type="search"
                              value={iconQuery}
                              onChange={(e) => setIconQuery(e.target.value)}
                              placeholder={copy('ស្វែងរករូបសញ្ញា...', 'Search icons (e.g. amok, tea, prawn)...')}
                            />
                          </label>
                          <div className="studio-icon-cats" role="tablist">
                            {FOOD_ICON_CATEGORIES.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                role="tab"
                                aria-selected={iconCategory === cat.id}
                                className={iconCategory === cat.id ? 'is-active' : ''}
                                onClick={() => setIconCategory(cat.id)}
                              >
                                {english ? cat.en : cat.km}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="studio-icon-grid">
                          {filteredIcons.map((icon) => {
                            const selected = item.iconKey === icon.id;
                            return (
                              <button
                                key={icon.id}
                                type="button"
                                className={`studio-icon-option ${selected ? 'is-selected' : ''}`}
                                aria-pressed={selected}
                                onClick={() => {
                                  updateItem(item.id, { iconKey: icon.id });
                                  setPickerItemId(null);
                                }}
                              >
                                <FoodDrinkIcon iconKey={icon.id} size={22} />
                                <span>{english ? icon.en : icon.km}</span>
                                {selected && <Check size={12} className="studio-icon-check" aria-hidden="true" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="pe-grid-2">
                      <label className="pe-label">
                        {copy('ឈ្មោះមុខម្ហូប (ខ្មែរ)', 'Item name (Khmer)')}
                        <input
                          type="text"
                          className="pe-input"
                          maxLength={200}
                          value={item.nameKm}
                          placeholder={copy('ឧ. អាម៉ុកត្រី', 'e.g. អាម៉ុកត្រី')}
                          onChange={(e) => updateItem(item.id, { nameKm: e.target.value })}
                        />
                      </label>
                      <label className="pe-label">
                        {copy('ឈ្មោះមុខម្ហូប (អង់គ្លេស)', 'Item name (English)')}
                        <input
                          type="text"
                          className="pe-input"
                          maxLength={200}
                          value={item.nameEn}
                          placeholder="e.g. Steamed Fish Amok"
                          onChange={(e) => updateItem(item.id, { nameEn: e.target.value })}
                        />
                      </label>
                    </div>

                    {menu.showDescriptions && (
                      <div className="pe-grid-2">
                        <label className="pe-label">
                          {copy('ការពិពណ៌នាខ្លី (ខ្មែរ · ជម្រើស)', 'Short note (Khmer · optional)')}
                          <input
                            type="text"
                            className="pe-input"
                            maxLength={500}
                            value={item.descriptionKm}
                            onChange={(e) => updateItem(item.id, { descriptionKm: e.target.value })}
                          />
                        </label>
                        <label className="pe-label">
                          {copy('ការពិពណ៌នាខ្លី (អង់គ្លេស · ជម្រើស)', 'Short note (English · optional)')}
                          <input
                            type="text"
                            className="pe-input"
                            maxLength={500}
                            value={item.descriptionEn}
                            onChange={(e) => updateItem(item.id, { descriptionEn: e.target.value })}
                          />
                        </label>
                      </div>
                    )}

                    <div className="pe-grid-2">
                      <label className="pe-label">
                        {copy('ព័ត៌មានអាឡែកហ្ស៊ី (ជម្រើស)', 'Allergens (optional)')}
                        <input
                          type="text"
                          className="pe-input"
                          maxLength={160}
                          value={item.allergens || ''}
                          placeholder={copy('ឧ. គ្រឿងសមុទ្រ, សណ្ដែកដី', 'e.g. Shellfish, Peanuts')}
                          onChange={(e) => updateItem(item.id, { allergens: e.target.value })}
                        />
                      </label>
                      <label className="pe-label">
                        {copy('រូបភាពម្ហូប (URL ជម្រើស)', 'Dish photo URL (optional)')}
                        <input
                          type="url"
                          className="pe-input"
                          maxLength={500}
                          value={item.imageUrl || ''}
                          placeholder="https://... or /images/..."
                          onChange={(e) => updateItem(item.id, { imageUrl: e.target.value })}
                        />
                      </label>
                    </div>

                    {wedding && canUploadPhoto && <label className="pe-label">
                      {copy('បង្ហោះរូបម្ហូប', 'Upload dish photo')}
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)}
                        onChange={event => void uploadItemPhoto(event, item.id)} />
                      {uploading?.id === item.id && <progress max={100} value={uploading.progress} />}
                    </label>}
                    {uploadError && uploading?.id == null && idx === 0 && <p role="alert">{uploadError}</p>}
                    <div className="studio-menu-item-footer">
                      <div className="studio-menu-tags">
                        {DIETARY_LABELS.map((tag) => {
                          const active = (item.dietaryTags || []).includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              aria-pressed={active}
                              className={`studio-menu-tag-chip ${active ? 'is-active' : ''}`}
                              onClick={() => toggleDietaryTag(item, tag.id)}
                            >
                              {english ? tag.en : tag.km}
                            </button>
                          );
                        })}
                      </div>
                      <label className="pe-label studio-inline-check">
                        <input
                          type="checkbox"
                          checked={item.enabled !== false}
                          onChange={(e) => updateItem(item.id, { enabled: e.target.checked })}
                        />
                        <span>{copy('បង្ហាញមុខម្ហូបនេះ', 'Visible')}</span>
                      </label>
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
