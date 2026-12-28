import React, { useEffect, useMemo, useRef } from 'react';
import { buildCombinedHeatmap } from '../services/progress';
import type { HabitWithMeta } from '../types/habit';

interface CombinedHeatmapProps {
  habits: readonly HabitWithMeta[];
  today: string;
}

const DAY_ROW_LABELS: Record<number, string> = {
  0: 'Sen',
  2: 'Rab',
  4: 'Jum',
};

const LEVEL_FILL: Record<-1 | 0 | 1 | 2 | 3 | 4, string> = {
  [-1]: 'var(--sw-heatmap-future)',
  0: 'var(--sw-heatmap-empty)',
  1: 'color-mix(in oklab, var(--sw-primary) 28%, var(--sw-heatmap-empty))',
  2: 'color-mix(in oklab, var(--sw-primary) 52%, var(--sw-heatmap-empty))',
  3: 'color-mix(in oklab, var(--sw-primary) 76%, var(--sw-heatmap-empty))',
  4: 'var(--sw-primary)',
};

const CombinedHeatmap: React.FC<CombinedHeatmapProps> = ({ habits, today }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const grid = useMemo(() => buildCombinedHeatmap(habits, today), [habits, today]);

  const cellSize = 11;
  const gap = 3;
  const step = cellSize + gap;
  const leftPad = 30;
  const topPad = 18;
  const totalWidth = leftPad + Math.max(1, grid.columns * step - gap);
  const totalHeight = topPad + 7 * step - gap;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [grid.columns]);

  return (
    <div
      ref={scrollRef}
      className="sw-heatmap-detail-scroll"
      tabIndex={0}
      role="region"
      aria-label="Heatmap gabungan 12 bulan"
    >
      <svg
        className="sw-heatmap-svg"
        width={totalWidth}
        height={totalHeight}
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        role="img"
        aria-label="Heatmap gabungan konsistensi habit 12 bulan terakhir"
      >
        {grid.monthLabels.map((m) => (
          <text
            key={`${m.label}-${m.col}`}
            x={leftPad + m.col * step}
            y={12}
            className="sw-heatmap-label"
          >
            {m.label}
          </text>
        ))}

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

        {grid.cells.map((cell) => {
          if (!cell.inRange) return null;
          return (
            <rect
              key={cell.date}
              x={leftPad + cell.col * step}
              y={topPad + cell.row * step}
              width={cellSize}
              height={cellSize}
              rx={2.5}
              fill={LEVEL_FILL[cell.level]}
            >
              <title>
                {cell.date}: {cell.completed}/{cell.scheduled} selesai
              </title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
};

export default CombinedHeatmap;
