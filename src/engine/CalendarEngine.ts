import { Temporal } from '@js-temporal/polyfill';
import type {
  CalendarDay,
  CalendarEngineOptions,
  CalendarState,
  ICalendarEngine,
  StateListener,
} from './types';

export class CalendarEngine implements ICalendarEngine {
  private cursor: Temporal.PlainDate;
  private selected: Temporal.PlainDate | null;
  private readonly weekStartsOn: number;
  private readonly listeners = new Set<StateListener>();

  constructor(options: CalendarEngineOptions = {}) {
    const today = Temporal.Now.plainDateISO();
    this.cursor = (options.initialDate ?? options.selectedDate ?? today).with({ day: 1 });
    this.selected = options.selectedDate ?? null;
    this.weekStartsOn = this.normalizeWeekday(options.weekStartsOn ?? 7);
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  getState(): CalendarState {
    return {
      year: this.cursor.year,
      month: this.cursor.month,
      selected: this.selected ? this.selected.toString() : null,
      weeks: this.buildWeeks(),
    };
  }

  goToPreviousMonth(): void {
    this.cursor = this.cursor.subtract({ months: 1 });
    this.emit();
  }

  goToNextMonth(): void {
    this.cursor = this.cursor.add({ months: 1 });
    this.emit();
  }

  goToPreviousYear(): void {
    this.cursor = this.cursor.subtract({ years: 1 });
    this.emit();
  }

  goToNextYear(): void {
    this.cursor = this.cursor.add({ years: 1 });
    this.emit();
  }

  goToMonth(year: number, month: number): void {
    this.cursor = Temporal.PlainDate.from({ year, month, day: 1 });
    this.emit();
  }

  selectDate(iso: string): void {
    const date = Temporal.PlainDate.from(iso);
    this.selected = date;
    // Move the cursor to the selected month so the grid shows it.
    this.cursor = date.with({ day: 1 });
    this.emit();
  }

  clearSelection(): void {
    this.selected = null;
    this.emit();
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------
  private buildWeeks(): CalendarDay[][] {
    const firstOfMonth = this.cursor.with({ day: 1 });
    const daysInMonth = firstOfMonth.daysInMonth;
    const today = Temporal.Now.plainDateISO();

    // Temporal: dayOfWeek is 1..7 (Mon..Sun). We normalize against weekStartsOn.
    const firstWeekday = firstOfMonth.dayOfWeek;
    const leading = (firstWeekday - this.weekStartsOn + 7) % 7;

    const gridStart = firstOfMonth.subtract({ days: leading });

    const totalCells = 42; // 6 weeks * 7 days
    const weeks: CalendarDay[][] = [];

    for (let row = 0; row < 6; row++) {
      const week: CalendarDay[] = [];
      for (let col = 0; col < 7; col++) {
        const index = row * 7 + col;
        const date = gridStart.add({ days: index });
        week.push(this.toCalendarDay(date, firstOfMonth.month, daysInMonth, today));
      }
      weeks.push(week);
      if ((row + 1) * 7 >= totalCells) break;
    }

    return weeks;
  }

  private toCalendarDay(
    date: Temporal.PlainDate,
    currentMonth: number,
    _daysInMonth: number,
    today: Temporal.PlainDate,
  ): CalendarDay {
    return {
      iso: date.toString(),
      day: date.day,
      month: date.month,
      year: date.year,
      isCurrentMonth: date.month === currentMonth,
      isToday: date.equals(today),
      isSelected: this.selected ? date.equals(this.selected) : false,
      dayOfWeek: date.dayOfWeek,
    };
  }

  private emit(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  private normalizeWeekday(value: number): number {
    if (!Number.isInteger(value) || value < 1 || value > 7) {
      throw new RangeError(`weekStartsOn must be an integer between 1 and 7. Received: ${value}`);
    }
    return value;
  }
}
