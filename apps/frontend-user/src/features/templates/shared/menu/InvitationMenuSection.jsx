import { useState } from 'react';
import {
  availableMealPeriods,
  DIETARY_LABELS,
  groupMenuByCategory,
  groupWeddingMenu,
  WEDDING_MENU_DAYS,
  normalizeEventMenu,
} from './menuModel';
import { FoodDrinkIcon } from './foodIcons';
import './invitation-menu.css';

export default function InvitationMenuSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  variant = 'editorial',
  wedding = true,
  theme = 'light',
  className = '',
}) {
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const menu = normalizeEventMenu(content?.eventMenuV1);
  if (!menu.enabled) return null;

  const periods = wedding ? WEDDING_MENU_DAYS : availableMealPeriods(menu);
  const activePeriod = periods.some((p) => p.id === selectedPeriod) ? selectedPeriod : (wedding ? 'day1' : 'all');
  const groups = wedding ? groupWeddingMenu(menu, activePeriod) : groupMenuByCategory(menu, activePeriod);
  if (!groupMenuByCategory(menu).length) return null;

  const bilingual = ['both', 'bilingual'].includes(String(content?.languageMode).toLowerCase());
  const heading = english
    ? menu.titleEn || menu.titleKm || 'Food & Drinks'
    : menu.titleKm || menu.titleEn || 'មុខម្ហូប និងភេសជ្ជៈ';
  const subtitle = english ? menu.subtitleEn || menu.subtitleKm : menu.subtitleKm || menu.subtitleEn;

  return (
    <section
      id="menu"
      className={`kp-menu-section kp-menu-section--${variant} ${className}`.trim()}
      data-theme={theme}
      data-tx-section="menu"
      data-preview-section="menu"
      aria-labelledby="kp-menu-heading"
      lang={english ? 'en' : 'km'}
    >
      <header className="kp-menu-header">
        <span className="kp-menu-kicker">
          {english ? 'Culinary Hospitality' : 'ម្ហូបអាហារ និងភេសជ្ជៈ'}
        </span>
        <h2 id="kp-menu-heading" className="kp-menu-title">
          {heading}
        </h2>
        {bilingual && !english && menu.titleEn && menu.titleEn !== heading && (
          <p className="kp-menu-title-alt" lang="en">{menu.titleEn}</p>
        )}
        {subtitle && <p className="kp-menu-subtitle">{subtitle}</p>}
      </header>

      {periods.length > 1 && (
        <div className="kp-menu-periods" role="group" aria-label={wedding ? (english ? 'Menu days' : 'ថ្ងៃនៃកម្មវិធី') : (english ? 'Meal periods' : 'ពេលវេលាអាហារ')}>
          {periods.map((period) => {
            const active = activePeriod === period.id;
            return (
              <button
                key={period.id}
                type="button"
                aria-pressed={active}
                className={`kp-menu-period-pill${active ? ' is-active' : ''}`}
                onClick={() => setSelectedPeriod(period.id)}
              >
                {english ? period.en : period.km}
              </button>
            );
          })}
        </div>
      )}

      {!groups.length && <p className="kp-menu-subtitle">{english ? 'The menu for this day has not been added yet.' : 'មិនទាន់មានបញ្ជីមុខម្ហូបសម្រាប់ថ្ងៃនេះទេ។'}</p>}
      <div className="kp-menu-groups">
        {groups.map((group) => (
          <div key={group.id} className="kp-menu-group">
            <h3 className="kp-menu-group-title">
              <span>{english ? group.en : group.km}</span>
              {bilingual && !english && (
                <span className="kp-menu-group-sub" lang="en">{group.en}</span>
              )}
            </h3>
            <ul className="kp-menu-list">
              {group.items.map((item) => {
                const primaryName = english
                  ? item.nameEn || item.nameKm
                  : item.nameKm || item.nameEn;
                const secondaryName = bilingual && !english && item.nameEn && item.nameEn !== primaryName
                  ? item.nameEn
                  : (bilingual && english && item.nameKm && item.nameKm !== primaryName ? item.nameKm : '');
                const desc = menu.showDescriptions
                  ? (english ? item.descriptionEn || item.descriptionKm : item.descriptionKm || item.descriptionEn)
                  : '';
                return (
                  <li key={item.id} className="kp-menu-item" data-menu-item-id={item.id}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={primaryName} className="kp-menu-item-thumb" loading="lazy" decoding="async" />
                    ) : (
                      <span className="kp-menu-item-icon" aria-hidden="true">
                        <FoodDrinkIcon iconKey={item.iconKey} size={22} />
                      </span>
                    )}
                    <div className="kp-menu-item-body">
                      <div className="kp-menu-item-name-row">
                        <strong className="kp-menu-item-name">{primaryName}</strong>
                        {secondaryName && (
                          <span className="kp-menu-item-name-alt">{secondaryName}</span>
                        )}
                      </div>
                      {desc && <p className="kp-menu-item-desc">{desc}</p>}
                      {((menu.showDietaryTags && item.dietaryTags?.length > 0) || item.allergens) && (
                        <div className="kp-menu-item-tags">
                          {menu.showDietaryTags && item.dietaryTags?.map((tagId) => {
                            const tagMeta = DIETARY_LABELS.find((t) => t.id === tagId);
                            return (
                              <span key={tagId} className="kp-menu-diet-pill">
                                {tagMeta ? (english ? tagMeta.en : tagMeta.km) : tagId}
                              </span>
                            );
                          })}
                          {item.allergens && (
                            <span className="kp-menu-diet-pill kp-menu-diet-pill--allergen">
                              {english ? `Allergen: ${item.allergens}` : `អាឡែហ្ស៊ី៖ ${item.allergens}`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
