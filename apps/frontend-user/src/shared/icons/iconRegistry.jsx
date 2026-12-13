import { Sparkles } from "lucide-react";
import { ICON_SIZES, USER_ICON_MAP } from "./iconConstants";

/**
 * Coherent operational icon primitive backed by tree-shaken Lucide vectors.
 * Keeps optical stroke weights aligned across Pocket Atelier surfaces while
 * leaving cultural invitation template artwork independent.
 */
export function AppIcon({
  name,
  size = "md",
  strokeWidth = 1.75,
  className = "",
  label,
  ...rest
}) {
  const Icon = USER_ICON_MAP[name] || Sparkles;
  const resolvedSize = typeof size === "number" ? size : ICON_SIZES[size] || ICON_SIZES.md;

  return (
    <Icon
      size={resolvedSize}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={label ? undefined : "true"}
      aria-label={label || undefined}
      {...rest}
    />
  );
}

export default AppIcon;
