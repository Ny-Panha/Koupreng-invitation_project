import { useEffect, useRef } from 'react';
import { useAppearanceStore } from '@/stores/useAppearanceStore';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import * as echarts from 'echarts/core';
import { BarChart, GaugeChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { chartCompact, chartPercent, chartValue, escapeHtml } from './chartFormat';

echarts.use([BarChart, LineChart, PieChart, GaugeChart, GridComponent, TooltipComponent, SVGRenderer]);

function withAlpha(color, alpha) {
  const raw = String(color || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(raw)) {
    const r = Number.parseInt(raw.slice(1, 3), 16);
    const g = Number.parseInt(raw.slice(3, 5), 16);
    const b = Number.parseInt(raw.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    const r = Number.parseInt(raw[1] + raw[1], 16);
    const g = Number.parseInt(raw[2] + raw[2], 16);
    const b = Number.parseInt(raw[3] + raw[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgbMatch = raw.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
  }
  return raw;
}

export default function ChartRenderer({
  rows = [],
  series = [],
  categories = [],
  gauge = null,
  kind = 'bar',
  currency,
  lang = 'km',
  onSelect,
  selectedKey,
  hiddenKeys,
  denominator,
}) {
  const host = useRef(null);
  const instance = useRef(null);
  const rawMode = useAppearanceStore((state) => state.mode);
  const resolvedMode = useAppearanceStore((state) => state.resolvedMode);
  const mode = rawMode === 'system' ? (resolvedMode || 'light') : rawMode;
  const reduced = usePrefersReducedMotion();
  const previousSignature = useRef('');

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    const chart = echarts.init(element, null, { renderer: 'svg' });
    instance.current = chart;

    let frame = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!element.isConnected) return;
        const { width, height } = element.getBoundingClientRect();
        if (width > 0 && height > 0 && (width !== lastWidth || height !== lastHeight)) {
          lastWidth = width;
          lastHeight = height;
          chart.resize();
        }
      });
    };

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(element);

    const handleBeforePrint = () => {
      chart.setOption({ animation: false });
      chart.resize();
    };
    const handleAfterPrint = () => {
      chart.setOption({ animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
      resize();
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      chart.dispose();
      instance.current = null;
    };
  }, []);

  useEffect(() => {
    const element = host.current;
    const chart = instance.current;
    if (!element || !chart) return;

    const style = getComputedStyle(element);
    const token = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
    const ink = token('--ui-theme-ink', '#1e2824');
    const muted = token('--ui-theme-muted', '#525f58');
    const line = token('--ui-theme-border', '#e4dccd');
    const surface = token('--ui-theme-surface', '#fffefb');
    const raised = token('--ui-theme-raised', '#ffffff');
    const track = token('--ui-theme-subtle', '#efebe2');

    const palette = [
      token('--ui-theme-action', '#1c3a32'),
      token('--ui-theme-gold', '#8c6628'),
      token('--ui-theme-info', '#1d5c77'),
      token('--ui-theme-success', '#166534'),
      token('--ui-theme-warning', '#92400e'),
      token('--ui-theme-muted', '#525f58'),
    ];

    const resolveTone = (tone, index = 0) => {
      if (tone === 'danger') return token('--ui-theme-danger', '#b91c1c');
      if (tone === 'success') return token('--ui-theme-success', '#166534');
      if (tone === 'warning') return token('--ui-theme-warning', '#92400e');
      if (tone === 'gold') return token('--ui-theme-gold', '#8c6628');
      if (tone === 'info') return token('--ui-theme-info', '#1d5c77');
      if (tone === 'muted') return token('--ui-theme-muted', '#525f58');
      if (tone === 'action') return token('--ui-theme-action', '#1c3a32');
      return palette[index % palette.length];
    };

    const en = lang === 'en';
    const format = (value) => chartValue(value, currency, lang);
    const compact = (value) => chartCompact(value, lang);
    const dayFormat = (value) => new Intl.DateTimeFormat(en ? 'en-US' : 'km-KH', {
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Phnom_Penh',
    }).format(value);

    const hidden = hiddenKeys instanceof Set ? hiddenKeys : new Set();
    const visibleRows = rows.filter((row) => !hidden.has(row.key));
    const visibleSeries = series.filter((entry) => !hidden.has(entry.key));
    const isNarrow = element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().width < 400;

    const tooltipBase = {
      renderMode: 'html',
      confine: true,
      transitionDuration: reduced ? 0 : 0.16,
      backgroundColor: raised,
      borderColor: line,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: ink, fontFamily: style.fontFamily, fontSize: 12 },
      extraCssText: 'border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,0.16);max-width:260px;white-space:normal;',
    };

    const base = {
      animation: !reduced,
      animationDuration: reduced ? 0 : 380,
      animationEasing: 'cubicOut',
      animationDurationUpdate: reduced ? 0 : 260,
      animationEasingUpdate: 'cubicOut',
      textStyle: { fontFamily: style.fontFamily, fontSize: 12, color: ink },
      color: palette,
    };

    let option;

    if (kind === 'donut') {
      const sliceDenominator = Number.isFinite(denominator) && denominator > 0
        ? denominator
        : rows.reduce((sum, row) => sum + (Number.isFinite(row.value) ? row.value : 0), 0);

      const data = visibleRows.map((row, index) => ({
        name: row.label,
        value: row.value,
        itemStyle: {
          color: row.tone ? resolveTone(row.tone, index) : palette[index % palette.length],
          opacity: selectedKey && row.key !== selectedKey ? 0.42 : 1,
        },
      }));

      option = {
        ...base,
        tooltip: {
          ...tooltipBase,
          trigger: 'item',
          formatter: (item) => {
            const pct = sliceDenominator > 0 ? chartPercent(item.value, sliceDenominator, lang) : '—';
            return `<div class="kp-tt-title"><span class="kp-tt-dot" style="background:${escapeHtml(item.color)}"></span>${escapeHtml(item.name)}</div>`
              + `<div class="kp-tt-row"><strong>${escapeHtml(format(item.value))}</strong><span>${escapeHtml(pct)}</span></div>`;
          },
        },
        series: [{
          type: 'pie',
          radius: ['56%', '88%'],
          center: ['50%', '50%'],
          startAngle: 90,
          padAngle: visibleRows.length > 1 ? 1.5 : 0,
          minAngle: 0,
          avoidLabelOverlap: true,
          label: { show: false },
          emphasis: { scale: true, scaleSize: 6 },
          itemStyle: { borderRadius: 4 },
          data,
        }],
      };
    } else if (kind === 'gauge') {
      const value = Number.isFinite(gauge?.value) ? gauge.value : 0;
      const total = Number.isFinite(gauge?.total) && gauge.total > 0 ? gauge.total : 0;
      const clampedPct = total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
      const fillTone = total > 0 && value > total && gauge?.overLimitTone ? gauge.overLimitTone : (gauge?.tone || 'action');
      const fillColor = resolveTone(fillTone, 0);

      option = {
        ...base,
        tooltip: {
          ...tooltipBase,
          trigger: 'item',
          formatter: () => {
            const pct = total > 0 ? chartPercent(value, total, lang) : '—';
            const numeratorLabel = format(value);
            const denominatorLabel = total > 0 ? format(total) : (en ? 'Unavailable' : 'មិនមានទិន្នន័យ');
            return `<div class="kp-tt-title"><span class="kp-tt-dot" style="background:${escapeHtml(fillColor)}"></span>${escapeHtml(gauge?.label || '')}</div>`
              + `<div class="kp-tt-row"><strong>${escapeHtml(pct)}</strong><span>${escapeHtml(numeratorLabel)} / ${escapeHtml(denominatorLabel)}</span></div>`;
          },
        },
        series: [{
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          center: ['50%', '79%'],
          radius: '118%',
          progress: {
            show: true,
            roundCap: true,
            width: 36,
            itemStyle: { color: fillColor },
          },
          axisLine: {
            roundCap: true,
            lineStyle: {
              width: 36,
              color: [[1, track]],
            },
          },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          title: { show: false },
          detail: { show: false },
          data: [{ value: clampedPct }],
        }],
      };
    } else if (kind === 'stacked-bar') {
      const axisLabels = categories.map((category) => (
        category.date ? dayFormat(new Date(`${category.date}T12:00:00+07:00`)) : category.label
      ));
      const fullLabels = categories.map((category) => category.label || category.date || '');

      const echartsSeries = visibleSeries.map((entry, idx) => {
        const fill = resolveTone(entry.tone, idx);
        return {
          name: entry.label,
          type: 'bar',
          stack: 'total',
          barMaxWidth: isNarrow ? 18 : 28,
          emphasis: { focus: 'series' },
          itemStyle: {
            color: fill,
            borderRadius: 5,
            borderColor: surface,
            borderWidth: 1,
          },
          data: entry.data,
        };
      });

      option = {
        ...base,
        grid: { left: 8, right: 12, top: 14, bottom: 26, containLabel: true },
        tooltip: {
          ...tooltipBase,
          trigger: 'axis',
          axisPointer: { type: 'shadow', shadowStyle: { color: withAlpha(muted, 0.08) } },
          formatter: (items) => {
            const list = Array.isArray(items) ? items : [items];
            if (!list.length) return '';
            const idx = list[0].dataIndex ?? 0;
            const header = fullLabels[idx] || list[0].axisValueLabel || '';
            const total = list.every((item) => Number.isFinite(item.value))
              ? list.reduce((sum, item) => sum + item.value, 0)
              : null;
            const lines = list.map((item) => (
              `<div class="kp-tt-row"><span><span class="kp-tt-dot" style="background:${escapeHtml(item.color)}"></span>${escapeHtml(item.seriesName)}</span><strong>${escapeHtml(format(item.value))}</strong></div>`
            )).join('');
            const totalRow = list.length > 1
              ? `<div class="kp-tt-total"><span>${escapeHtml(en ? 'Total' : 'សរុប')}</span><strong>${escapeHtml(format(total))}</strong></div>`
              : '';
            return `<div class="kp-tt-header">${escapeHtml(header)}</div>${lines}${totalRow}`;
          },
        },
        xAxis: {
          type: 'category',
          data: axisLabels,
          axisLine: { lineStyle: { color: line } },
          axisTick: { show: false },
          axisLabel: { color: muted, fontSize: 11, hideOverlap: true },
        },
        yAxis: {
          type: 'value',
          minInterval: currency ? undefined : 1,
          axisLabel: { color: muted, fontSize: 11, formatter: compact },
          splitLine: { lineStyle: { color: line, type: 'dashed' } },
        },
        series: echartsSeries,
      };
    } else if (kind === 'line') {
      const multiSeries = visibleSeries.length > 0 && categories.length > 0;
      if (multiSeries) {
        const axisLabels = categories.map((category) => (
          category.date ? dayFormat(new Date(`${category.date}T12:00:00+07:00`)) : category.label
        ));
        const fullLabels = categories.map((category) => category.label || category.date || '');

        option = {
          ...base,
          grid: { left: 8, right: 16, top: 18, bottom: 26, containLabel: true },
          tooltip: {
            ...tooltipBase,
            trigger: 'axis',
            axisPointer: { type: 'line', lineStyle: { color: withAlpha(muted, 0.4), type: 'dashed' } },
            formatter: (items) => {
              const list = Array.isArray(items) ? items : [items];
              if (!list.length) return '';
              const idx = list[0].dataIndex ?? 0;
              const header = fullLabels[idx] || list[0].axisValueLabel || '';
              const lines = list.map((item) => (
                `<div class="kp-tt-row"><span><span class="kp-tt-dot" style="background:${escapeHtml(item.color)}"></span>${escapeHtml(item.seriesName)}</span><strong>${escapeHtml(format(item.value))}</strong></div>`
              )).join('');
              return `<div class="kp-tt-header">${escapeHtml(header)}</div>${lines}`;
            },
          },
          xAxis: {
            type: 'category',
            boundaryGap: false,
            data: axisLabels,
            axisLine: { lineStyle: { color: line } },
            axisTick: { show: false },
            axisLabel: { color: muted, fontSize: 11, hideOverlap: true },
          },
          yAxis: {
            type: 'value',
            minInterval: currency ? undefined : 1,
            axisLabel: { color: muted, fontSize: 11, formatter: compact },
            splitLine: { lineStyle: { color: line, type: 'dashed' } },
          },
          series: visibleSeries.map((entry, idx) => {
            const stroke = resolveTone(entry.tone, idx);
            return {
              name: entry.label,
              type: 'line',
              smooth: 0.35,
              smoothMonotone: 'x',
              showSymbol: categories.length <= 16,
              symbol: 'circle',
              symbolSize: 6,
              connectNulls: false,
              lineStyle: { width: 2.5, color: stroke },
              itemStyle: { color: stroke },
              emphasis: { focus: 'series' },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: withAlpha(stroke, 0.22) },
                  { offset: 1, color: withAlpha(stroke, 0.01) },
                ]),
              },
              data: entry.data,
            };
          }),
        };
      } else {
        const stroke = resolveTone(visibleRows[0]?.tone || 'action', 0);
        option = {
          ...base,
          grid: { left: 8, right: 18, top: 18, bottom: 26, containLabel: true },
          tooltip: {
            ...tooltipBase,
            trigger: 'axis',
            axisPointer: { type: 'line', lineStyle: { color: withAlpha(muted, 0.4), type: 'dashed' } },
            formatter: (items) => {
              const item = Array.isArray(items) ? items[0] : items;
              if (!item) return '';
              const dateVal = Array.isArray(item.value) ? item.value[0] : item.name;
              const numVal = Array.isArray(item.value) ? item.value[1] : item.value;
              return `<div class="kp-tt-header">${escapeHtml(dayFormat(dateVal))}</div>`
                + `<div class="kp-tt-row"><span><span class="kp-tt-dot" style="background:${escapeHtml(stroke)}"></span>${escapeHtml(en ? 'Recorded' : 'បានកត់ត្រា')}</span><strong>${escapeHtml(format(numVal))}</strong></div>`;
            },
          },
          xAxis: {
            type: 'time',
            minInterval: 86400000,
            axisLine: { lineStyle: { color: line } },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { color: muted, fontSize: 11, hideOverlap: true, formatter: dayFormat },
          },
          yAxis: {
            type: 'value',
            minInterval: currency ? undefined : 1,
            axisLabel: { color: muted, fontSize: 11, formatter: compact },
            splitLine: { lineStyle: { color: line, type: 'dashed' } },
          },
          series: [{
            type: 'line',
            smooth: 0.35,
            smoothMonotone: 'x',
            showSymbol: visibleRows.length <= 16,
            symbol: 'circle',
            symbolSize: 7,
            connectNulls: false,
            lineStyle: { width: 2.5, color: stroke },
            itemStyle: { color: stroke },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: withAlpha(stroke, 0.24) },
                { offset: 1, color: withAlpha(stroke, 0.01) },
              ]),
            },
            data: visibleRows.map((row) => [new Date(`${row.date || row.key}T12:00:00+07:00`).getTime(), row.value]),
          }],
        };
      }
    } else {
      const data = visibleRows.map((row, index) => ({
        name: row.label,
        value: row.value,
        itemStyle: {
          color: row.tone ? resolveTone(row.tone, index) : resolveTone('action', index),
          opacity: selectedKey && row.key !== selectedKey ? 0.45 : 1,
        },
      }));
      option = {
        ...base,
        grid: { left: 6, right: isNarrow ? 56 : 86, top: 6, bottom: 20, containLabel: true },
        tooltip: {
          ...tooltipBase,
          trigger: 'axis',
          axisPointer: { type: 'shadow', shadowStyle: { color: withAlpha(muted, 0.08) } },
          formatter: (items) => {
            const item = Array.isArray(items) ? items[0] : items;
            if (!item) return '';
            return `<div class="kp-tt-title"><span class="kp-tt-dot" style="background:${escapeHtml(item.color)}"></span>${escapeHtml(item.name)}</div>`
              + `<div class="kp-tt-row"><strong>${escapeHtml(format(item.value))}</strong></div>`;
          },
        },
        xAxis: {
          type: 'value',
          splitNumber: isNarrow ? 3 : 4,
          axisLabel: { color: muted, fontSize: 11, hideOverlap: true, formatter: compact },
          minInterval: currency ? undefined : 1,
          splitLine: { lineStyle: { color: line, type: 'dashed' } },
        },
        yAxis: {
          type: 'category',
          inverse: true,
          data: visibleRows.map((row) => row.label),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: ink, width: isNarrow ? 124 : 168, overflow: 'truncate', ellipsis: '…', lineHeight: 20, fontSize: isNarrow ? 11.5 : 12 },
        },
        series: [{
          type: 'bar',
          data,
          barMaxWidth: 22,
          label: { show: true, position: 'right', color: ink, fontSize: 11, formatter: (item) => format(item.value) },
          itemStyle: { borderRadius: [0, 8, 8, 0] },
          emphasis: { itemStyle: { opacity: 1 } },
        }],
      };
    }

    const signature = `${kind}:${series.length > 0 ? 'multi' : 'single'}`;
    const kindChanged = previousSignature.current !== signature;
    chart.setOption(option, kindChanged ? { notMerge: true } : { replaceMerge: ['series'] });
    previousSignature.current = signature;

    chart.off('click');
    if (onSelect && (kind === 'donut' || kind === 'bar')) {
      chart.on('click', (event) => {
        const row = visibleRows[event.dataIndex];
        if (row && row.selectable !== false) onSelect(row.key);
      });
    }
  }, [rows, series, categories, gauge, kind, currency, lang, mode, reduced, onSelect, selectedKey, hiddenKeys, denominator]);

  const heightStyle = kind === 'bar'
    ? { height: Math.max(140, Math.min(280, Math.max(1, rows.length) * 42 + 56)) }
    : undefined;

  return (
    <div
      className={`kp-chart-canvas is-${kind}`}
      style={heightStyle}
      ref={host}
      aria-hidden="true"
    />
  );
}
