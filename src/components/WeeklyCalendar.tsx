import React, { useMemo } from 'react';
import { useLang, useT } from '../i18n';
import { getLast7Days } from '../utils/date';

interface WeeklyCalendarProps {
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  today,
  selectedDate,
  onSelectDate,
}) => {
  const lang = useLang();
  const tr = useT();
  const days = useMemo(() => getLast7Days(today, lang), [today, lang]);

  return (
    <nav className="sw-week-calendar" aria-label={tr.weeklyCalendar.ariaLabel}>
      {days.map((day) => {
        const isSelected = day.date === selectedDate;
        return (
          <button
            key={day.date}
            type="button"
            className={`sw-week-day${day.isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
            aria-label={day.fullLabel}
            aria-pressed={isSelected}
            aria-current={day.isToday ? 'date' : undefined}
            onClick={() => onSelectDate(day.date)}
          >
            <span className="sw-week-day-label">{day.dayShort}</span>
            <span className="sw-week-day-num">{day.dayNumber}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default WeeklyCalendar;
