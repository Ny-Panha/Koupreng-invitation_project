import { useMemo } from "react";
import { Activity, Gauge, BarChart2 } from "lucide-react";

export function RequestMetricsChart({ events, stats, lang }) {
  // Compute time buckets for RPM sparkline (last 10 buckets of 10-second intervals)
  const rpmPoints = useMemo(() => {
    if (!events || events.length === 0) return [];

    const now = Date.now();
    const bucketCount = 12;
    const bucketIntervalMs = 5000; // 5-second slices
    const buckets = new Array(bucketCount).fill(0);

    for (const ev of events) {
      const evTime = new Date(ev.timestamp).getTime();
      const ageMs = now - evTime;
      const index = Math.floor(ageMs / bucketIntervalMs);
      if (index >= 0 && index < bucketCount) {
        buckets[bucketCount - 1 - index]++;
      }
    }

    const maxVal = Math.max(...buckets, 1);
    const width = 240;
    const height = 48;
    const stepX = width / (bucketCount - 1);

    const coords = buckets.map((count, i) => {
      const x = i * stepX;
      const y = height - (count / maxVal) * (height - 8) - 4;
      return { x, y, count };
    });

    const pathD = coords.reduce((acc, pt, i) => {
      return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, "");

    const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`;

    return { coords, pathD, areaD, currentRpm: buckets[bucketCount - 1] * 12 };
  }, [events]);

  const total = stats?.totalRequests || 0;
  const successCount = stats?.successCount || 0;
  const clientErrCount = stats?.clientErrorCount || 0;
  const serverErrCount = stats?.serverErrorCount || 0;

  const successPct = total > 0 ? (successCount / total) * 100 : 100;
  const clientErrPct = total > 0 ? (clientErrCount / total) * 100 : 0;
  const serverErrPct = total > 0 ? (serverErrCount / total) * 100 : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {/* 1. Live Traffic Velocity / RPM Sparkline */}
      <div className="flex flex-col justify-between rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--ui-theme-gold)]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--ka-text)]">
              {lang === "km" ? "ល្បឿនសំណើ (RPM)" : "Live Traffic Rate"}
            </span>
          </div>
          <span className="font-mono text-sm font-bold text-[var(--ui-theme-gold)] tabular-nums">
            {rpmPoints.currentRpm || 0} req/m
          </span>
        </div>

        {/* SVG Sparkline */}
        <div className="mt-3 h-14 w-full">
          <svg viewBox="0 0 240 48" className="h-full w-full overflow-visible" role="img" aria-label="Request velocity sparkline">
            <defs>
              <linearGradient id="rpmGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ui-theme-gold)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--ui-theme-gold)" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {rpmPoints.areaD && (
              <path d={rpmPoints.areaD} fill="url(#rpmGradient)" />
            )}
            {rpmPoints.pathD && (
              <path
                d={rpmPoints.pathD}
                fill="none"
                stroke="var(--ui-theme-gold)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {rpmPoints.coords?.map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r="2.5"
                fill="var(--ui-theme-gold)"
              />
            ))}
          </svg>
        </div>
      </div>

      {/* 2. Latency Health & SLA Profile */}
      <div className="flex flex-col justify-between rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[var(--ui-theme-info)]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--ka-text)]">
              {lang === "km" ? "ថេរវេលា (Latency & p95)" : "Latency Profile"}
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--ka-text-muted)] tabular-nums">
            Avg: <strong className="text-[var(--ka-text)]">{stats?.avgDurationMs || 0}ms</strong>
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] text-[var(--ka-text-muted)]">
              {lang === "km" ? "ថេរវេលាទី ៩៥%" : "95th Percentile"}
            </div>
            <div className="font-mono text-xl font-bold text-[var(--ui-theme-info)] tabular-nums">
              {stats?.p95DurationMs || 0}
              <span className="text-xs font-normal text-[var(--ka-text-muted)]">ms</span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-[var(--ka-text-muted)]">
              {lang === "km" ? "សំណើយឺត" : "Slow Requests"}
            </div>
            <div className="font-mono text-lg font-bold text-[var(--ui-theme-warning)] tabular-nums">
              {stats?.slowRequestsCount || 0}
            </div>
          </div>
        </div>

        {/* Progress Bar Gauge */}
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--ka-surface-3)]">
          <div
            style={{ width: `${Math.min(100, ((stats?.avgDurationMs || 0) / 500) * 100)}%` }}
            className={`h-full rounded-full transition-all ${
              (stats?.avgDurationMs || 0) > 300 ? "bg-[var(--ui-theme-warning)]" : "bg-[var(--ui-theme-info)]"
            }`}
          />
        </div>
      </div>

      {/* 3. HTTP Outcome Distribution */}
      <div className="flex flex-col justify-between rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-4 shadow-[var(--ka-shadow-subtle)] sm:col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-[var(--ui-theme-success)]" aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--ka-text)]">
              {lang === "km" ? "លទ្ធផល HTTP Status" : "Status Distribution"}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--ui-theme-success)] tabular-nums">
            {total > 0 ? Math.round(successPct) : 100}% OK
          </span>
        </div>

        {/* Stacked Percentage Bar */}
        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[var(--ka-surface-3)]">
          <div
            style={{ width: `${successPct}%` }}
            className="bg-[var(--ui-theme-success)] transition-all"
            title={`2xx Success: ${successCount}`}
          />
          <div
            style={{ width: `${clientErrPct}%` }}
            className="bg-[var(--ui-theme-warning)] transition-all"
            title={`4xx Client Errors: ${clientErrCount}`}
          />
          <div
            style={{ width: `${serverErrPct}%` }}
            className="bg-[var(--ui-theme-danger)] transition-all"
            title={`5xx Server Errors: ${serverErrCount}`}
          />
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center justify-between text-[11px] font-mono tabular-nums">
          <div className="flex items-center gap-1.5 text-[var(--ui-theme-success)]">
            <span className="h-2 w-2 rounded-full bg-[var(--ui-theme-success)]" aria-hidden="true" />
            <span>2xx: {successCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[var(--ui-theme-warning)]">
            <span className="h-2 w-2 rounded-full bg-[var(--ui-theme-warning)]" aria-hidden="true" />
            <span>4xx: {clientErrCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[var(--ui-theme-danger)]">
            <span className="h-2 w-2 rounded-full bg-[var(--ui-theme-danger)]" aria-hidden="true" />
            <span>5xx: {serverErrCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

