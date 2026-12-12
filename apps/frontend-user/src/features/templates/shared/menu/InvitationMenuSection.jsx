import { DIETARY_LABELS, groupMenuByCategory, normalizeEventMenu } from './menuModel';
import { FoodDrinkIcon } from './foodIcons';
import './invitation-menu.css';

export default function InvitationMenuSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  variant = 'editorial',
  className = '',
}) {
  const menu = normalizeEventMenu(content?.eventMenuV1);
  if (!menu.enabled) return null;
  const groups = groupMenuByCategory(menu);
  if (!groups.length) return null;

  const bilingual = ['both', 'bilingual'].includes(String(content?.languageMode).toLowerCase());
  const heading = english
    ? menu.titleEn || menu.titleKm || 'Wedding Banquet Menu'
    : menu.titleKm || menu.titleEn || 'បញ្ជីមុខម្ហូប និងភេសជ្ជៈ';
  const subtitle = english ? menu.subtitleEn || menu.subtitleKm : menu.subtitleKm || menu.subtitleEn;

  return (
    <section
      id="menu"
      className={`kp-menu-section kp-menu-section--${variant} ${className}`.trim()}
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
                      <img src={item.imageUrl} alt={primaryName} className="kp-menu-item-thumb" loading="lazy" />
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
                      {menu.showDietaryTags && item.dietaryTags?.length > 0 && (
                        <div className="kp-menu-item-tags">
                          {item.dietaryTags.map((tagId) => {
                            const tagMeta = DIETARY_LABELS.find((t) => t.id === tagId);
                            return (
                              <span key={tagId} className="kp-menu-diet-pill">
                                {tagMeta ? (english ? tagMeta.en : tagMeta.km) : tagId}
                              </span>
                            );
                          })}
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
