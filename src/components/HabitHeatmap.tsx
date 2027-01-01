import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatUnitDisplay } from '../constants/habitOptions';
import { t, useLang, useT, type Lang } from '../i18n';
import type { GoalHistoryEntry } from '../types/habit';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
  getHeatmapLevelFill,
  type HeatmapCell,
} from '../services/heatmap';
import { formatNumber } from '../services/goals';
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

function getDetailStatusLabel(cell: HeatmapCell, lang: Lang): string {
  const dict = t(lang).heatmap;
  if (cell.state === 'pre-start') {
    return dict.preStart;
  }
  if (cell.habitType === 'count') {
    const displayUnit = formatUnitDisplay(cell.unit, cell.target, lang);
    const unitText = displayUnit ? ` ${displayUnit}` : '';
    return `${formatNumber(cell.value, lang)}/${formatNumber(cell.target, lang)}${unitText}`;
  }
  return cell.state === 'checked' ? dict.done : dict.notDone;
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
  const lang = useLang();
  const tr = useT();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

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
      lang,
    });
  }, [variant, startDate, today, checkIns, checkInValues, goalHistory, lang]);

  const fixedDayLabels = [
    tr.date.daysShort[0],
    '',
    tr.date.daysShort[2],
    '',
    tr.date.daysShort[4],
    '',
    tr.date.daysShort[6],
  ];

  const monthLabelByCol = useMemo(() => {
    const map = new Map<number, string>();
    const labels = grid.monthLabels;
    for (let i = 0; i < labels.length; i += 1) {
      const m = labels[i];
      if (
        variant === 'detail' &&
        i === 0 &&
        labels.length > 1 &&
        labels[1].col - m.col < 2
      ) {
        continue;
      }
      map.set(m.col, m.label);
    }
    return map;
  }, [grid.monthLabels, variant]);

  const selectedCell = useMemo(
    () =>
      selectedDate
        ? (grid.cells.find((c) => c.date === selectedDate) ?? null)
        : null,
    [grid.cells, selectedDate],
  );

  useEffect(() => {
    setSelectedDate(null);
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
          aria-label={tr.heatmap.cardAria}
        >
          {grid.cells.map((cell) => {
            const fill = getHeatmapLevelFill(cell.level, colorCssVar);
            const isPulsing =
              cell.level === 4 && pulseKey > 0 && pulseDate === cell.date;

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
          {fixedDayLabels.map((label, idx) => (
            <span key={idx}>{label}</span>
          ))}
        </div>

        <div
          ref={scrollRef}
          className="sw-heatmap-detail-scroll sw-detail-scroll"
          tabIndex={0}
          role="region"
          aria-label={tr.heatmap.detailAria}
        >
          <div
            className="sw-detail-grid"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest('button')) return;
              const rect = event.currentTarget.getBoundingClientRect();
              const relX = event.clientX - rect.left;
              const relY = event.clientY - rect.top - 19; // header 16px + gap 3px
              if (relY < -3) return;
              const step = 15; // sel 12px + gap 3px
              const col = Math.max(
                0,
                Math.min(grid.columns - 1, Math.floor((relX + 1.5) / step)),
              );
              const row = Math.max(
                0,
                Math.min(6, Math.floor((relY + 1.5) / step)),
              );
              const cell = grid.cells[col * 7 + row];
              if (cell && cell.state !== 'future') {
                setSelectedDate(cell.date);
              }
            }}
          >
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
                    const isPreStart = cell.state === 'pre-start';
                    const statusLabel = getDetailStatusLabel(cell, lang);
                    const cellFill =
                      !isPreStart && cell.level > 0
                        ? getHeatmapLevelFill(cell.level, colorCssVar)
                        : undefined;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        className={`sw-detail-cell${isPreStart ? ' is-pre-start' : ''}${isToday ? ' is-today' : ''}`}
                        style={
                          cellFill ? { backgroundColor: cellFill } : undefined
                        }
                        aria-label={`${formatReadableLocalDate(cell.date, lang)}, ${statusLabel}`}
                        onClick={() => setSelectedDate(cell.date)}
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
          ? `${formatReadableLocalDate(selectedCell.date, lang)} · ${getDetailStatusLabel(selectedCell, lang)}`
          : tr.heatmap.tapHint}
      </p>
    </div>
  );
};

export default HabitHeatmap;
