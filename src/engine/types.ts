import type { Temporal } from '@js-temporal/polyfill';

/**
 * Represents a single day cell in the calendar grid.
 */
export interface CalendarDay {
  /** ISO date string (YYYY-MM-DD) */
  iso: string;
  /** Day of month (1-31) */
  day: number;
  /** Month number (1-12) */
  month: number;
  /** Year */
  year: number;
  /** True if the day belongs to the currently displayed month */
  isCurrentMonth: boolean;
  /** True if the day matches today's date */
  isToday: boolean;
  /** True if the day matches the currently selected date */
  isSelected: boolean;
  /** Day of week (1=Monday ... 7=Sunday), following Temporal convention */
  dayOfWeek: number;
}

/**
 * Snapshot of the engine state, suitable for binding to a reactive UI.
 */
export interface CalendarState {
  /** Year of the displayed month */
  year: number;
  /** Month number (1-12) of the displayed month */
  month: number;
  /** Currently selected date (ISO string) or null */
  selected: string | null;
  /** Calendar grid organized by weeks (rows of 7 days) */
  weeks: CalendarDay[][];
}

/**
 * Listener type for state-change subscriptions.
 */
export type StateListener = (state: CalendarState) => void;

/**
 * Options accepted by the CalendarEngine constructor.
 */
export interface CalendarEngineOptions {
  /** Initial date displayed by the engine. Defaults to today. */
  initialDate?: Temporal.PlainDate;
  /** Pre-selected date. Defaults to null (no selection). */
  selectedDate?: Temporal.PlainDate | null;
  /**
   * First day of the week (1=Monday ... 7=Sunday).
   * Defaults to 7 (Sunday) which matches common US/BR calendars.
   */
  weekStartsOn?: number;
}

/**
 * Public API contract for any headless calendar engine.
 * The Vue component depends on this interface, not the concrete class.
 */
export interface ICalendarEngine {
  getState(): CalendarState;
  goToPreviousMonth(): void;
  goToNextMonth(): void;
  goToPreviousYear(): void;
  goToNextYear(): void;
  goToMonth(year: number, month: number): void;
  selectDate(iso: string): void;
  clearSelection(): void;
  subscribe(listener: StateListener): () => void;
}
