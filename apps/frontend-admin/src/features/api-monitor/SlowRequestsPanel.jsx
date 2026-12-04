import { Clock, TrendingUp, AlertCircle } from "lucide-react";

export function SlowRequestsPanel({ topEndpoints, lang }) {
  if (!topEndpoints || topEndpoints.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-5 text-center shadow-[var(--ka-shadow-xs)]">
        <Clock className="mx-auto h-6 w-6 text-[var(--ka-text-muted)]" />
        <p className="mt-2 text-xs font-medium text-[var(--ka-text-muted)]">
          {lang === "km" ? "មិនទាន់មានទិន្នន័យស្ថិតិផ្លូវនៅឡើយទេ" : "No endpoint statistics recorded yet"}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] p-5 shadow-[var(--ka-shadow-xs)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[var(--ui-theme-gold)]" />
          <h3 className="text-sm font-semibold text-[var(--ka-text)]">
            {lang === "km" ? "ផ្លូវដែលត្រូវបានហៅញឹកញាប់ និងល្បឿនមធ្យម" : "Top Endpoints & Latency Profile"}
          </h3>
        </div>
        <span className="text-[11px] font-medium text-[var(--ka-text-muted)]">
          {lang === "km" ? "តម្រៀបតាមចំនួនសំណើ" : "Sorted by request volume"}
        </span>
      </div>

      <div className="mt-4 divide-y divide-[var(--ka-border-default)]">
        {topEndpoints.map((ep, idx) => {
          const isHighLatency = ep.avgDurationMs >= 500;
          return (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 min-w-[200px]">
                <span className="font-mono text-[10px] font-bold text-[var(--ka-text-muted)] w-5">
                  #{idx + 1}
                </span>
                <span className="rounded bg-[var(--ka-surface-2)] border border-[var(--ka-border-default)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ka-text-secondary)]">
                  {ep.method}
                </span>
                <span className="font-mono font-medium text-[var(--ka-text)]">
                  {ep.pattern || "—"}
                </span>
              </div>

              <div className="flex items-center gap-4 text-right">
                <div>
                  <span className="text-[10px] text-[var(--ka-text-muted)]">{lang === "km" ? "សំណើ" : "Calls"}:</span>{" "}
                  <span className="font-mono font-semibold text-[var(--ka-text)]">{ep.count}</span>
                </div>

                <div>
                  <span className="text-[10px] text-[var(--ka-text-muted)]">{lang === "km" ? "មធ្យម" : "Avg"}:</span>{" "}
                  <span
                    className={`font-mono font-bold ${
                      isHighLatency
                        ? "text-[var(--ui-theme-warning)]"
                        : "text-[var(--ka-text)]"
                    }`}
                  >
                    {ep.avgDurationMs}ms
                  </span>
                </div>

                {ep.errorCount > 0 && (
                  <div className="flex items-center gap-1 text-[var(--ui-theme-danger)]">
                    <AlertCircle className="h-3 w-3" />
                    <span className="font-mono font-semibold">{ep.errorCount} err</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

