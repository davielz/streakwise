import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { GoalHistoryEntry } from '../types/habit';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
  type HeatmapCell,
} from '../services/heatmap';
import { formatReadableLocalDate } from '../utils/date';

interface HabitHeatmapProps {
  variant: 'card' | 'detail';
  startDate: string;
  today: string;
  checkIns: readonly string[];
  checkInValues?: Readonly<Record<string, number>>;
  goalHistory?: readonly GoalHistoryEntry[];
  colorCssVar: string;
  scrollTrigger?: number;
  pulseDate?: string | null;
  pulseKey?: number;
}

const FIXED_DAY_LABELS = ['Sen', '', 'Rab', '', 'Jum', '', 'Min'] as const;

function getDetailStatusLabel(state: HeatmapCell['state']): string {
  switch (state) {
    case 'checked':
      return 'Selesai';
    case 'pre-start':
      return 'Sebelum tanggal mulai';
    default:
      return 'Belum selesai';
  }
}

const HabitHeatmap: React.FC<HabitHeatmapProps> = ({
  variant,
  startDate,
  today,
  checkIns,
  checkInValues,
  goalHistory,
  colorCssVar,
  scrollTrigger = 0,
  pulseDate = null,
  pulseKey = 0,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [selectedCell, setSelectedCell] = useState<{
    date: string;
    state: HeatmapCell['state'];
  } | null>(null);

  const grid = useMemo(() => {
    const windowRange =
      variant === 'card'
        ? getCardHeatmapWindow(today)
        : getDetailHeatmapWindow(startDate, today);

    return buildHeatmapGrid({
      ...windowRange,
      habitStartDate: startDate,
      today,
      checkIns,
      checkInValues,
      goalHistory,
    });
  }, [variant, startDate, today, checkIns, checkInValues, goalHistory]);

  const monthLabelByCol = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of grid.monthLabels) {
      map.set(m.col, m.label);
    }
    return map;
  }, [grid.monthLabels]);

  useEffect(() => {
    setSelectedCell(null);
  }, [startDate, today]);

  useEffect(() => {
    if (variant !== 'detail' || !scrollRef.current) return;
    const el = scrollRef.current;
    const rafId = window.requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [variant, grid.columns, scrollTrigger]);

  if (variant === 'card') {
    const cellSize = 4;
    const gap = 1.5;
    const step = cellSize + gap;
    const totalWidth = Math.max(1, grid.columns * step - gap);
    const totalHeight = 7 * step - gap;

    return (
      <div className="sw-heatmap-card-wrap">
        <svg
          className="sw-heatmap-svg sw-heatmap-card"
          viewBox={`0 0 ${totalWidth} ${totalHeight}`}
          width="100%"
          role="img"
          aria-label="Heatmap konsistensi habit 6 bulan terakhir"
        >
          {grid.cells.map((cell) => {
            const isChecked = cell.state === 'checked';
            const fill = isChecked
              ? colorCssVar
              : 'var(--sw-heatmap-empty)';
            const isPulsing =
              isChecked && pulseKey > 0 && pulseDate === cell.date;

            return (
              <rect
                key={isPulsing ? `${cell.date}-${pulseKey}` : cell.date}
                x={cell.col * step}
                y={cell.row * step}
                width={cellSize}
                height={cellSize}
                rx={1}
                fill={fill}
                className={isPulsing ? 'sw-heatmap-cell-pulse' : undefined}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div className="sw-detail-heatmap">
      <div className="sw-heatmap-fixed-layout">
        <div className="sw-detail-days" aria-hidden="true">
          <span />
          {FIXED_DAY_LABELS.map((label, idx) => (
            <span key={idx}>{label}</span>
          ))}
        </div>

        <div
          ref={scrollRef}
          className="sw-heatmap-detail-scroll sw-detail-scroll"
          tabIndex={0}
          role="region"
          aria-label="Heatmap detail habit"
        >
          <div className="sw-detail-grid">
            {Array.from({ length: grid.columns }, (_, colIdx) => {
              const colCells = grid.cells.slice(colIdx * 7, colIdx * 7 + 7);
              const monthLabel = monthLabelByCol.get(colIdx) ?? '';

              return (
                <React.Fragment key={colIdx}>
                  <span className="sw-detail-month" aria-hidden="true">
                    {monthLabel}
                  </span>
                  {colCells.map((cell) => {
                    if (cell.state === 'future') {
                      return (
                        <span
                          key={cell.date}
                          className="sw-detail-cell-spacer"
                          aria-hidden="true"
                        />
                      );
                    }

                    const isToday = cell.date === today;
                    const isChecked = cell.state === 'checked';
                    const isPreStart = cell.state === 'pre-start';
                    const statusLabel = getDetailStatusLabel(cell.state);

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        className={`sw-detail-cell${isPreStart ? ' is-pre-start' : ''}${isToday ? ' is-today' : ''}`}
                        style={
                          isChecked
                            ? { backgroundColor: colorCssVar }
                            : undefined
                        }
                        aria-label={`${formatReadableLocalDate(cell.date)}, ${statusLabel}`}
                        onClick={() =>
                          setSelectedCell({
                            date: cell.date,
                            state: cell.state,
                          })
                        }
                      />
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      <p className="sw-detail-cell-info" aria-live="polite">
        {selectedCell
          ? `${formatReadableLocalDate(selectedCell.date)} — ${getDetailStatusLabel(selectedCell.state)}`
          : 'Ketuk kotak untuk melihat tanggalnya.'}
      </p>
    </div>
  );
};

export default HabitHeatmap;
