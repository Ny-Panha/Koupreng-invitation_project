import { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

function formatNumeric(value, { currency, lang, maximumFractionDigits, isIntegerTarget }) {
  if (!Number.isFinite(value)) return '—';
  const normalized = isIntegerTarget ? Math.round(value) : Math.round(value * 100) / 100;
  const locale = lang === 'en' ? 'en-US' : 'km-KH';
  if (currency) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'USD' ? 2 : 0,
      maximumFractionDigits: maximumFractionDigits ?? 2,
    }).format(normalized);
  }
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: maximumFractionDigits ?? (isIntegerTarget ? 0 : 2),
  }).format(normalized);
}

export default function AnimatedKpiValue({
  value,
  currency,
  lang = 'km',
  suffix = '',
  fallback = '—',
  maximumFractionDigits,
  animateInTest = false,
  className = '',
}) {
  const reduced = usePrefersReducedMotion();
  const isTest = !animateInTest && Boolean(import.meta.env?.MODE === 'test' || globalThis.__vitest_worker__);
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const isIntegerTarget = isValid && Number.isInteger(value) && !currency;
  const instant = reduced || isTest;

  const [displayValue, setDisplayValue] = useState(() => (isValid ? (instant ? value : 0) : null));
  const latestValue = useRef(isValid && instant ? value : 0);

  useEffect(() => {
    if (!isValid) {
      latestValue.current = 0;
      setDisplayValue(null);
      return undefined;
    }
    if (instant) {
      latestValue.current = value;
      setDisplayValue(value);
      return undefined;
    }
    const start = Number.isFinite(latestValue.current) ? latestValue.current : 0;
    if (start === value) {
      setDisplayValue(value);
      return undefined;
    }
    const controls = animate(start, value, {
      duration: 0.44,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => {
        latestValue.current = latest;
        setDisplayValue(latest);
      },
      onComplete: () => {
        latestValue.current = value;
        setDisplayValue(value);
      },
    });
    return () => {
      controls.stop();
    };
  }, [value, isValid, instant]);

  if (!isValid) {
    return <span className={className}>{fallback}</span>;
  }

  const finalText = `${formatNumeric(value, { currency, lang, maximumFractionDigits, isIntegerTarget })}${suffix}`;
  const currentText = `${formatNumeric(displayValue ?? value, { currency, lang, maximumFractionDigits, isIntegerTarget })}${suffix}`;

  if (instant) {
    return (
      <span className={`kp-kpi-animated ${className}`.trim()}>
        {finalText}
      </span>
    );
  }

  return (
    <span className={`kp-kpi-animated ${className}`.trim()}>
      <span className="sr-only">{finalText}</span>
      <span aria-hidden="true">{currentText}</span>
    </span>
  );
}
