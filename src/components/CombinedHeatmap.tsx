import React, { useEffect, useMemo, useRef } from 'react';
import { buildCombinedHeatmap } from '../services/progress';
import type { HabitWithMeta } from '../types/habit';

interface CombinedHeatmapProps {
  habits: readonly HabitWithMeta[];
  today: string;
  scrollTrigger?: number;
}

const DAY_ROW_LABELS: Record<number, string> = {
  0: 'Sen',
  2: 'Rab',
  4: 'Jum',
  6: 'Min',
};

const LEVEL_FILL: Record<-1 | 0 | 1 | 2 | 3 | 4, string> = {
  [-1]: 'var(--sw-heatmap-empty)',
  0: 'var(--sw-heatmap-empty)',
  1: 'color-mix(in oklab, var(--sw-primary) 28%, var(--sw-heatmap-empty))',
  2: 'color-mix(in oklab, var(--sw-primary) 52%, var(--sw-heatmap-empty))',
  3: 'color-mix(in oklab, var(--sw-primary) 76%, var(--sw-heatmap-empty))',
  4: 'var(--sw-primary)',
};

const CombinedHeatmap: React.FC<CombinedHeatmapProps> = ({
  habits,
  today,
  scrollTrigger = 0,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const grid = useMemo(() => buildCombinedHeatmap(habits, today), [habits, today]);

  const cellSize = 11;
  const gap = 3;
  const step = cellSize + gap;
  const labelWidth = 28;
  const topPad = 18;
  const gridWidth = Math.max(1, grid.columns * step - gap);
  const totalHeight = topPad + 7 * step - gap;
  // Area terlihat (sisi kanan): gelombang kiri-ke-kanan hanya untuk ~22 kolom terakhir (<= 700ms).
  const waveStartCol = Math.max(0, grid.columns - 22);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const rafId = window.requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [grid.columns, scrollTrigger]);

  return (
    <div className="sw-heatmap-fixed-layout">
      <svg
        className="sw-heatmap-svg sw-combined-days"
        width={labelWidth}
        height={totalHeight}
        viewBox={`0 0 ${labelWidth} ${totalHeight}`}
        aria-hidden="true"
      >
        {Object.entries(DAY_ROW_LABELS).map(([rowStr, label]) => (
          <text
            key={label}
            x={0}
            y={topPad + Number(rowStr) * step + cellSize - 2}
            className="sw-heatmap-label"
          >
            {label}
          </text>
        ))}
      </svg>

      <div
        ref={scrollRef}
        className="sw-heatmap-detail-scroll sw-combined-scroll"
        tabIndex={0}
        role="region"
        aria-label="Heatmap gabungan 12 bulan"
      >
        <svg
          key={scrollTrigger}
          className="sw-heatmap-svg"
          width={gridWidth}
          height={totalHeight}
          viewBox={`0 0 ${gridWidth} ${totalHeight}`}
          role="img"
          aria-label="Heatmap gabungan konsistensi habit 12 bulan terakhir"
        >
          {grid.monthLabels.map((m) => (
            <text
              key={`${m.label}-${m.col}`}
              x={m.col * step}
              y={12}
              className="sw-heatmap-label"
            >
              {m.label}
            </text>
          ))}

          {grid.cells.map((cell) => {
            const inWave = scrollTrigger > 0 && cell.col >= waveStartCol;
            const delayMs = inWave ? (cell.col - waveStartCol) * 18 : 0;

            return (
              <rect
                key={cell.date}
                x={cell.col * step}
                y={topPad + cell.row * step}
                width={cellSize}
                height={cellSize}
                rx={2.5}
                fill={LEVEL_FILL[cell.level]}
                className={inWave ? 'sw-combined-cell-in' : undefined}
                style={inWave ? { animationDelay: `${delayMs}ms` } : undefined}
              >
                <title>
                  {cell.date}: {cell.completed}/{cell.scheduled} selesai
                </title>
              </rect>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default CombinedHeatmap;
