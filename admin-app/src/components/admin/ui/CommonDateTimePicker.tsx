'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

import { Label } from '@/components/admin/ui/Label';
import { DATE_TIME_PICKER_CLASSES as styles } from '@/data/common/admin-ui';
import { formatDateTime, toDateTimeLocal } from '@/lib/post-load-form';
import { cn } from '@/lib/utils';
import type { CommonDateTimePickerProps } from '@/types/components/admin';

const HALF_HOUR_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const PANEL_MAX_WIDTH = 520;
const VIEWPORT_MARGIN = 8;

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const DAY_MONTH_FORMAT = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
});
const TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
const MONTH_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
});

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

function formatDayHeading(day: Date, now: Date): string {
  const weekdayDate = `${WEEKDAY_FORMAT.format(day)} ${DAY_MONTH_FORMAT.format(day)}`;
  if (sameDay(day, now)) return `Today, ${weekdayDate}`;
  if (sameDay(day, new Date(startOfDay(now).getTime() + DAY_MS))) {
    return `Tomorrow, ${weekdayDate}`;
  }
  return weekdayDate;
}

/** Month cells, Monday-first and padded to full weeks. */
function buildMonthGrid(viewMonth: Date): (Date | null)[] {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from(
    { length: startOffset },
    () => null
  );
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Half-hour slots for `day`, floored at `earliest` on its own day. */
function slotsForDay(day: Date, earliest: Date): Date[] {
  const dayStart = sameDay(day, earliest) ? earliest.getTime() : day.getTime();
  const start = Math.ceil(dayStart / HALF_HOUR_MS) * HALF_HOUR_MS;
  const slots: Date[] = [];
  for (let t = start; t < day.getTime() + DAY_MS; t += HALF_HOUR_MS) {
    slots.push(new Date(t));
  }
  return slots;
}

type PanelPosition = { left: number; top: number; width: number };

export function CommonDateTimePicker({
  id,
  label,
  hint,
  placeholder,
  value,
  earliest,
  now,
  onChange,
  footer,
  clearable,
  invalid,
}: CommonDateTimePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const selected = value ? new Date(value) : null;
  const earliestDay = startOfDay(earliest);
  const [pendingDay, setPendingDay] = React.useState(() =>
    startOfDay(selected ?? earliest)
  );
  const [viewMonth, setViewMonth] = React.useState(() =>
    startOfDay(selected ?? earliest)
  );
  const containerRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<PanelPosition | null>(null);

  const updatePosition = React.useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(
      PANEL_MAX_WIDTH,
      window.innerWidth - VIEWPORT_MARGIN * 2
    );
    const left = Math.min(
      rect.left,
      window.innerWidth - width - VIEWPORT_MARGIN
    );
    setPosition({
      left: Math.max(left, VIEWPORT_MARGIN),
      top: rect.bottom + 6,
      width,
    });
  }, []);

  const open = () => {
    const base = startOfDay(
      selected && selected.getTime() >= earliest.getTime() ? selected : earliest
    );
    setPendingDay(base);
    setViewMonth(base);
    setIsOpen(true);
  };

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [isOpen]);

  const grid = React.useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const slots = React.useMemo(
    () => slotsForDay(pendingDay, earliest),
    [pendingDay, earliest]
  );

  const canGoPrevMonth =
    viewMonth.getFullYear() > earliestDay.getFullYear() ||
    (viewMonth.getFullYear() === earliestDay.getFullYear() &&
      viewMonth.getMonth() > earliestDay.getMonth());

  const shiftMonth = (delta: number) =>
    setViewMonth(
      new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1)
    );

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div ref={containerRef} className="relative">
        <div
          id={id}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={open}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              open();
            }
          }}
          className={cn(styles.control, invalid && styles.controlInvalid)}
        >
          <Calendar aria-hidden="true" className={styles.icon} />
          <span
            className={cn(
              styles.text,
              value ? styles.value : styles.placeholder
            )}
          >
            {value ? formatDateTime(value) : placeholder}
          </span>
        </div>
        {clearable && value ? (
          <button
            type="button"
            aria-label="Clear date"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
            }}
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 text-[11px] font-medium leading-4 text-[#566881] hover:underline"
          >
            Clear
          </button>
        ) : null}

        {isOpen && position
          ? createPortal(
              <div
                ref={panelRef}
                role="dialog"
                aria-label="Pick date and time"
                style={{
                  position: 'fixed',
                  left: position.left,
                  top: position.top,
                  width: position.width,
                }}
                className={cn(styles.panel, 'z-[80]')}
              >
                <div className={styles.body}>
                  <div className={styles.calendar}>
                    <div className={styles.calendarHeader}>
                      <button
                        type="button"
                        aria-label="Previous month"
                        disabled={!canGoPrevMonth}
                        onClick={() => shiftMonth(-1)}
                        className={styles.nav}
                      >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                      </button>
                      <span className={styles.month}>
                        {MONTH_FORMAT.format(viewMonth)}
                      </span>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => shiftMonth(1)}
                        className={styles.nav}
                      >
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className={styles.weekRow}>
                      {WEEKDAY_HEADERS.map((day) => (
                        <span key={day}>{day}</span>
                      ))}
                    </div>
                    <div className={styles.dayGrid}>
                      {grid.map((day, index) =>
                        day ? (
                          <button
                            key={day.toISOString()}
                            type="button"
                            disabled={day.getTime() < earliestDay.getTime()}
                            onClick={() => setPendingDay(day)}
                            className={cn(
                              styles.day,
                              sameDay(day, pendingDay) && styles.daySelected
                            )}
                          >
                            {day.getDate()}
                          </button>
                        ) : (
                          <span key={`blank-${index}`} />
                        )
                      )}
                    </div>
                  </div>

                  <div className={styles.divider} />

                  <div className={styles.slots}>
                    <p className={styles.slotsHeading}>
                      {formatDayHeading(pendingDay, now)}
                      {slots.length
                        ? `, from ${TIME_FORMAT.format(slots[0])}`
                        : ''}
                    </p>
                    {slots.length ? (
                      <div className={styles.slotList}>
                        {slots.map((slot) => (
                          <button
                            key={slot.toISOString()}
                            type="button"
                            onClick={() => {
                              onChange(toDateTimeLocal(slot));
                              setIsOpen(false);
                            }}
                            className={cn(
                              styles.slot,
                              selected?.getTime() === slot.getTime() &&
                                styles.slotSelected
                            )}
                          >
                            {TIME_FORMAT.format(slot)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className={styles.slotEmpty}>
                        No times left this day.
                      </p>
                    )}
                  </div>
                </div>
                {footer ? <div className={styles.footer}>{footer}</div> : null}
              </div>,
              document.body
            )
          : null}
      </div>
      {hint ? (
        <p
          className={cn(
            'text-[11.5px] text-muted-foreground',
            invalid && 'font-medium text-[#D97706]'
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
