/**
 * Koupreng Cultural SVG Ornament Primitives
 * Deliberately restrained Cambodian Kbach, Lotus & Crest geometries.
 * Uses currentColor / semantic gold tokens, aria-hidden="true", zero inline <style>.
 */

export function KbachCornerOrnament({
  corner = "top-left",
  size = 44,
  className = "",
}) {
  const transforms = {
    "top-left": undefined,
    "top-right": "scale(-1, 1)",
    "bottom-left": "scale(1, -1)",
    "bottom-right": "scale(-1, -1)",
  };
  const flip = transforms[corner];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: flip } : undefined}
    >
      <path
        d="M5 38V14.5C5 9.25 9.25 5 14.5 5H38"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M11 30V16.5C11 13.46 13.46 11 16.5 11H30"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      <path
        d="M5 17.5C8.5 17.5 11.2 14.8 11.2 11.2C14.8 11.2 17.5 8.5 17.5 5"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.2" cy="9.2" r="1.6" fill="currentColor" fillOpacity="0.72" />
    </svg>
  );
}

export function CeremonialDivider({
  variant = "crest",
  className = "",
}) {
  return (
    <svg
      width="220"
      height="16"
      viewBox="0 0 220 16"
      fill="none"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <line
        x1="0"
        y1="8"
        x2="86"
        y2="8"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.35"
      />
      <line
        x1="134"
        y1="8"
        x2="220"
        y2="8"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.35"
      />
      {variant === "crest" ? (
        <>
          <path
            d="M110 2L116 8L110 14L104 8L110 2Z"
            stroke="currentColor"
            strokeWidth="1.15"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <circle cx="96" cy="8" r="1.5" fill="currentColor" fillOpacity="0.55" />
          <circle cx="124" cy="8" r="1.5" fill="currentColor" fillOpacity="0.55" />
        </>
      ) : (
        <circle cx="110" cy="8" r="2.2" fill="currentColor" fillOpacity="0.6" />
      )}
    </svg>
  );
}

export function KouprengCrestMark({ size = 36, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20 3L26.2 7.2L33.5 6.5L32.8 13.8L37 20L32.8 26.2L33.5 33.5L26.2 32.8L20 37L13.8 32.8L6.5 33.5L7.2 26.2L3 20L7.2 13.8L6.5 6.5L13.8 7.2L20 3Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <circle
        cx="20"
        cy="20"
        r="9.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
      <path
        d="M20 13.2C21.8 15.8 22.8 17.8 22.8 20C22.8 22.2 21.5 23.8 20 25.2C18.5 23.8 17.2 22.2 17.2 20C17.2 17.8 18.2 15.8 20 13.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LotusWatermark({ size = 128, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M60 18C68 34 73 48 73 62C73 74 67.2 84 60 92C52.8 84 47 74 47 62C47 48 52 34 60 18Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M60 92C45 86 31 74 26 55C39 57 48 64 54 74"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M60 92C75 86 89 74 94 55C81 57 72 64 66 74"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M42 97H78"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}
