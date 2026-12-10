import { getFoodIconMeta } from './foodIconCatalog';

export function FoodDrinkIcon({ iconKey, size = 22, className = '', title }) {
  const meta = getFoodIconMeta(iconKey);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
    >
      {title && <title>{title}</title>}
      {meta.paths}
    </svg>
  );
}
