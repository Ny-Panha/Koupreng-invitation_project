import { Component, lazy, Suspense, useId, useMemo, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import AnimatedKpiValue from './AnimatedKpiValue';
import {
  chartPercent,
  chartRows,
  chartValue,
  normalizeSeriesData,
  validateGauge,
} from './chartFormat';
import './DataChart.css';

const ChartRenderer = lazy(() => import('./ChartRenderer'));

class ChartBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed
      ? <p className="kp-chart-unavailable" role="status">{this.props.message}</p>
      : this.props.children;
  }
}

function toneClass(tone) {
  return ['action', 'gold', 'info', 'success', 'warning', 'danger', 'muted'].includes(tone)
    ? `is-${tone}`
    : 'is-action';
}

// Accepts authorized, already loaded aggregates. It never fetches or expands a roster.
export default function DataChart({
  title,
  description,
  rows = [],
  series = [],
  categories = [],
  gauge = null,
  currency,
  kind = 'bar',
  onSelect,
  selectedKey,
  actions,
  summary,
  maxVisible = 8,
  className = '',
  centerLabel,
  denominator,
  interactiveLegend,
  emptyMessage,
  methodNote,
  transitionKey,
  toolbar,
}) {
  const lang = useLanguageStore((state) => state.lang);
  const en = lang === 'en';
  const id = useId();
  const reduced = usePrefersReducedMotion();
  const [hiddenKeys, setHiddenKeys] = useState(() => new Set());

  const isMultiSeries = Array.isArray(series) && series.length > 0 && Array.isArray(categories) && categories.length > 0;
  const isGauge = kind === 'gauge';

  const valid = useMemo(() => (isMultiSeries || isGauge ? [] : chartRows(rows, kind)), [rows, kind, isMultiSeries, isGauge]);
  const visible = useMemo(() => (kind === 'bar' ? valid.slice(0, maxVisible) : valid), [valid, kind, maxVisible]);

  const { validSeries, invalidCount: seriesInvalidCount } = useMemo(
    () => (isMultiSeries ? normalizeSeriesData(series, categories) : { validSeries: [], invalidCount: 0 }),
    [isMultiSeries, series, categories],
  );

  const gaugeState = useMemo(() => (isGauge ? validateGauge(gauge) : null), [isGauge, gauge]);

  const invalid = isGauge
    ? 0
    : isMultiSeries
      ? seriesInvalidCount
      : rows.length - valid.length;

  const empty = isGauge
    ? !gaugeState?.valid
    : isMultiSeries
      ? !validSeries.length || !categories.length || validSeries.every((entry) => entry.data.every((val) => !val))
      : !visible.length || (kind === 'donut' && !visible.some((row) => row.value > 0));

  const legendItems = useMemo(() => {
    if (isMultiSeries) {
      return validSeries.map((entry, idx) => ({
        key: entry.key,
        label: entry.label,
        tone: entry.tone || ['action', 'gold', 'info', 'success', 'warning', 'muted'][idx % 6],
        total: entry.data.every(Number.isFinite) ? entry.data.reduce((sum, value) => sum + value, 0) : null,
      }));
    }
    if (kind === 'donut') {
      return valid.map((row, idx) => ({
        key: row.key,
        label: row.label,
        tone: row.tone || ['action', 'gold', 'info', 'muted'][idx % 4],
        total: row.value,
      }));
    }
    return [];
  }, [isMultiSeries, validSeries, kind, valid]);

  const showLegend = interactiveLegend !== undefined
    ? Boolean(interactiveLegend) && legendItems.length > 0
    : legendItems.length > 1;

  const activeHidden = useMemo(() => {
    if (!showLegend) return new Set();
    const availableKeys = new Set(legendItems.map((item) => item.key));
    return new Set([...hiddenKeys].filter((key) => availableKeys.has(key)));
  }, [showLegend, legendItems, hiddenKeys]);

  const allHidden = showLegend && legendItems.length > 0 && activeHidden.size >= legendItems.length;

  const toggleLegendKey = (key) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const resetLegend = () => setHiddenKeys(new Set());

  const totalDonutAll = useMemo(
    () => (Number.isFinite(denominator) && denominator > 0
      ? denominator
      : valid.reduce((sum, row) => sum + row.value, 0)),
    [denominator, valid],
  );

  const visibleDonutTotal = useMemo(
    () => valid
      .filter((row) => !activeHidden.has(row.key))
      .reduce((sum, row) => sum + row.value, 0),
    [valid, activeHidden],
  );

  const tableRowCount = isGauge ? (gaugeState?.valid ? 3 : 0) : isMultiSeries ? categories.length : valid.length;
  const fallbackEmpty = emptyMessage || (en ? 'No data to visualize in this scope.' : 'មិនមានទិន្នន័យសម្រាប់បង្ហាញក្នុងជម្រើសនេះទេ។');

  return (
    <MotionConfig reducedMotion="user">
      <figure className={`kp-chart kp-chart--${kind} ${className}`.trim()} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-description` : undefined}>
        <figcaption className="kp-chart-heading">
          <div>
            <h2 id={`${id}-title`}>{title}</h2>
            {description && <p id={`${id}-description`}>{description}</p>}
          </div>
          {actions}
        </figcaption>

        {toolbar}
        {summary && <p className="kp-chart-summary">{summary}</p>}

        {invalid > 0 && (
          <p role="status" className="kp-chart-note">
            {en ? `${invalid} invalid values are excluded.` : `តម្លៃមិនត្រឹមត្រូវ ${invalid} ត្រូវបានដកចេញ។`}
          </p>
        )}

        {empty ? (
          <div className="kp-chart-empty" role="status">
            {isGauge && gauge?.unavailableLabel ? gauge.unavailableLabel : fallbackEmpty}
          </div>
        ) : (
          <>
            {showLegend && (
              <div className="kp-chart-legend" role="group" aria-label={en ? `${title} legend` : `សញ្ញាសម្គាល់ ${title}`}>
                {legendItems.map((item) => {
                  const isVisible = !activeHidden.has(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`kp-legend-pill ${toneClass(item.tone)}${isVisible ? '' : ' is-hidden'}`}
                      aria-pressed={isVisible}
                      onClick={() => toggleLegendKey(item.key)}
                    >
                      <span className="kp-legend-swatch" aria-hidden="true" />
                      <span className="kp-legend-label">{item.label}</span>
                      <span className="kp-legend-value">{chartValue(item.total, currency, lang)}</span>
                    </button>
                  );
                })}
                {activeHidden.size > 0 && (
                  <button type="button" className="kp-legend-reset" onClick={resetLegend}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{en ? 'Show all' : 'បង្ហាញទាំងអស់'}</span>
                  </button>
                )}
              </div>
            )}

            <ChartBoundary message={en ? 'The chart is unavailable. The data remains available below.' : 'មិនអាចបង្ហាញក្រាហ្វបានទេ។ ទិន្នន័យនៅតែអាចមើលខាងក្រោម។'}>
              <Suspense fallback={<div className="kp-chart-loading" role="status">{en ? 'Loading visualization…' : 'កំពុងផ្ទុកក្រាហ្វ…'}</div>}>
                <motion.div
                  key={transitionKey || kind}
                  className="kp-chart-plot"
                  initial={reduced ? false : { opacity: 0.72, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
                >
                  {allHidden ? (
                    <div className="kp-chart-empty" role="status">
                      <span>{en ? 'All series are hidden.' : 'ទិន្នន័យទាំងអស់ត្រូវបានលាក់។'}</span>
                      <button type="button" className="kp-legend-reset" onClick={resetLegend}>
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>{en ? 'Show all' : 'បង្ហាញទាំងអស់'}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <ChartRenderer
                        rows={visible}
                        series={validSeries}
                        categories={categories}
                        gauge={gauge}
                        kind={kind}
                        currency={currency}
                        lang={lang}
                        onSelect={onSelect}
                        selectedKey={selectedKey}
                        hiddenKeys={activeHidden}
                        denominator={totalDonutAll}
                      />
                      {kind === 'donut' && centerLabel && (
                        <div className="kp-chart-center">
                          <strong>
                            <AnimatedKpiValue
                              value={activeHidden.size > 0 ? visibleDonutTotal : totalDonutAll}
                              currency={currency}
                              lang={lang}
                            />
                          </strong>
                          <span>
                            {activeHidden.size > 0
                              ? `${centerLabel} · ${chartPercent(visibleDonutTotal, totalDonutAll, lang)}`
                              : centerLabel}
                          </span>
                        </div>
                      )}
                      {isGauge && gaugeState?.valid && (
                        <div className="kp-chart-gauge-center">
                          <strong>
                            <AnimatedKpiValue
                              value={Math.round(gaugeState.percent)}
                              lang={lang}
                              suffix="%"
                            />
                          </strong>
                          <span>{gauge?.subtitle || `${chartValue(gaugeState.value, currency, lang)} / ${chartValue(gaugeState.total, currency, lang)}`}</span>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              </Suspense>
            </ChartBoundary>

            {kind === 'bar' && valid.length > visible.length && (
              <p className="kp-chart-note">
                {en
                  ? `Showing the first ${visible.length} of ${valid.length} categories. All values are in the data table.`
                  : `បង្ហាញ ${visible.length} ក្នុងចំណោម ${valid.length} ប្រភេទ។ តម្លៃទាំងអស់មានក្នុងតារាងទិន្នន័យ។`}
              </p>
            )}
          </>
        )}

        {methodNote && (
          <details className="kp-chart-method">
            <summary>{en ? 'How this is counted' : 'របៀបរាប់'}</summary>
            <p>{methodNote}</p>
          </details>
        )}

        {tableRowCount > 0 && <details className="kp-chart-data">
          <summary>
            {en ? 'View data' : 'មើលទិន្នន័យ'}
            <span>{tableRowCount} {en ? (tableRowCount === 1 ? 'row' : 'rows') : 'ជួរ'}</span>
          </summary>
          <div className="kp-chart-table-scroll" tabIndex={0} role="region" aria-label={title}>
            {isGauge ? (
              <table>
                <caption className="sr-only">{title}</caption>
                <thead>
                  <tr>
                    <th scope="col">{en ? 'Metric' : 'សូចនាករ'}</th>
                    <th scope="col">{currency || (en ? 'Value' : 'តម្លៃ')}</th>
                  </tr>
                </thead>
                <tbody>
                  {gaugeState?.valid ? (
                    <>
                      <tr>
                        <th scope="row">{gauge?.numeratorLabel || (en ? 'Numerator' : 'ចំនួនសម្រេច')}</th>
                        <td>{chartValue(gaugeState.value, currency, lang)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{gauge?.denominatorLabel || (en ? 'Denominator' : 'ចំនួនសរុប')}</th>
                        <td>{chartValue(gaugeState.total, currency, lang)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{en ? 'Rate' : 'អត្រា'}</th>
                        <td>{chartPercent(gaugeState.value, gaugeState.total, lang)}</td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <th scope="row">{gauge?.label || title}</th>
                      <td>{en ? 'Unavailable' : 'មិនមានទិន្នន័យ'}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : isMultiSeries ? (
              <table>
                <caption className="sr-only">{title}</caption>
                <thead>
                  <tr>
                    <th scope="col">{en ? 'Category / date' : 'ប្រភេទ / កាលបរិច្ឆេទ'}</th>
                    {validSeries.map((entry) => (
                      <th key={entry.key} scope="col">{entry.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category, idx) => (
                    <tr key={category.key || category.date || idx}>
                      <th scope="row">{category.label || category.date}</th>
                      {validSeries.map((entry) => (
                        <td key={entry.key}>{chartValue(entry.data[idx], currency, lang)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table>
                <caption className="sr-only">{title} · {currency || (en ? 'Records' : 'កំណត់ត្រា')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{en ? 'Category / date' : 'ប្រភេទ / កាលបរិច្ឆេទ'}</th>
                    <th scope="col">{currency || (en ? 'Records' : 'កំណត់ត្រា')}</th>
                  </tr>
                </thead>
                <tbody>
                  {valid.map((row) => (
                    <tr key={row.key}>
                      <th scope="row">
                        {onSelect && row.selectable !== false ? (
                          <button type="button" aria-pressed={row.key === selectedKey} onClick={() => onSelect(row.key)}>
                            {row.label}
                          </button>
                        ) : row.label}
                      </th>
                      <td>{chartValue(row.value, currency, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </details>}
      </figure>
    </MotionConfig>
  );
}
