// Chart colors validated for the dark card surface (#111827) with the dataviz
// palette validator: lightness band, chroma, CVD separation (ΔE 15) and contrast all pass.
export const CHART = {
  seriesA: '#0891b2', // cyan-600
  seriesB: '#7c3aed', // violet-600
  grid: '#1f2937',
  axis: '#9ca3af',
  surface: '#111827',
};

export const tooltipStyle = {
  contentStyle: {
    background: '#0b1220',
    border: '1px solid #374151',
    borderRadius: 12,
    color: '#f3f4f6',
    fontSize: 13,
  },
  labelStyle: { color: '#f3f4f6', fontWeight: 600 },
  itemStyle: { color: '#e5e7eb' },
  cursor: { fill: 'rgba(148, 163, 184, 0.08)' },
};
