import React, { useEffect, useMemo, useRef } from 'react';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
} from '../services/heatmap';

interface HabitHeatmapProps {
  variant: 'card' | 'detail';
  startDate: string;
  today: string;
  checkIns: readonly string[];
  colorCssVar: string;
}

const DAY_ROW_LABELS: Record<number, string> = {
  0: 'Sen',
  2: 'Rab',
  4: 'Jum',
};

const HabitHeatmap: React.FC<HabitHeatmapProps> = ({
  variant,
  startDate,
  today,
  checkIns,
  colorCssVar,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const grid = useMemo(() => {
    const windowRange =
      variant === 'card'
        ? getCardHeatmapWindow(startDate, today)
        : getDetailHeatmapWindow(startDate, today);

    return buildHeatmapGrid({
      ...windowRange,
      habitStartDate: startDate,
      today,
      checkIns,
    });
  }, [variant, startDate, today, checkIns]);

  const cellSize = variant === 'card' ? 4 : 12;
  const gap = variant === 'card' ? 1.5 : 3;
  const step = cellSize + gap;
  const leftPad = variant === 'detail' ? 30 : 0;
  const topPad = variant === 'detail' ? 18 : 0;
  const gridWidth = Math.max(1, grid.columns * step - gap);
  const gridHeight = 7 * step - gap;
  const totalWidth = leftPad + gridWidth;
  const totalHeight = topPad + gridHeight;

  useEffect(() => {
    if (variant !== 'detail' || !scrollRef.current) return;
    // Posisi awal di bulan terbaru (kanan bila melewati hari ini, atau posisi bulan today)
    const todayPrefix = today.slice(0, 7);
    const targetCell = grid.cells.find(
      (c) => c.date.startsWith(todayPrefix) && c.state !== 'outside',
    );
    const el = scrollRef.current;
    if (targetCell) {
      const targetX = leftPad + targetCell.col * step;
      el.scrollLeft = Math.max(0, targetX - el.clientWidth + 70);
    } else {
      el.scrollLeft = el.scrollWidth;
    }
  }, [variant, today, grid, leftPad, step]);

  const svgElement = (
    <svg
      className={`sw-heatmap-svg sw-heatmap-${variant}`}
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      width={variant === 'card' ? '100%' : totalWidth}
      height={variant === 'card' ? undefined : totalHeight}
      role="img"
      aria-label="Heatmap konsistensi habit"
    >
      {variant === 'detail' &&
        grid.monthLabels.map((m) => (
          <text
            key={`${m.label}-${m.col}`}
            x={leftPad + m.col * step}
            y={12}
            className="sw-heatmap-label"
          >
            {m.label}
          </text>
        ))}

      {variant === 'detail' &&
        Object.entries(DAY_ROW_LABELS).map(([rowStr, label]) => {
          const row = Number(rowStr);
          return (
            <text
              key={label}
              x={0}
              y={topPad + row * step + cellSize - 2}
              className="sw-heatmap-label"
            >
              {label}
            </text>
          );
        })}

      {grid.cells.map((cell) => {
        if (cell.state === 'outside') return null;
        const fill =
          cell.state === 'checked'
            ? colorCssVar
            : cell.state === 'empty'
              ? 'var(--sw-heatmap-empty)'
              : 'var(--sw-heatmap-future)';

        return (
          <rect
            key={cell.date}
            x={leftPad + cell.col * step}
            y={topPad + cell.row * step}
            width={cellSize}
            height={cellSize}
            rx={variant === 'card' ? 1 : 2.5}
            fill={fill}
          />
        );
      })}
    </svg>
  );

  if (variant === 'card') {
    return <div className="sw-heatmap-card-wrap">{svgElement}</div>;
  }

  return (
    <div
      ref={scrollRef}
      className="sw-heatmap-detail-scroll"
      tabIndex={0}
      role="region"
      aria-label="Heatmap detail habit"
    >
      {svgElement}
    </div>
  );
};

export default HabitHeatmap;
