import { Activity } from "lucide-react";
import { ADMIN_ICON_MAP, ADMIN_ICON_SIZES } from "./iconConstants";

/**
 * Unified SILK OS operational icon primitive for Koupreng Admin.
 */
export function AdminIcon({
  name,
  size = "md",
  strokeWidth = 1.75,
  className = "",
  label,
  ...rest
}) {
  const Icon = ADMIN_ICON_MAP[name] || Activity;
  const resolvedSize = typeof size === "number" ? size : ADMIN_ICON_SIZES[size] || ADMIN_ICON_SIZES.md;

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

export default AdminIcon;
