<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Temporal } from '@js-temporal/polyfill';
import { useCalendarEngine } from '../composables/useCalendarEngine';

interface Props {
  modelValue?: string | null;
  placeholder?: string;
  weekStartsOn?: number;
  locale?: string;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  placeholder: 'Select a date',
  weekStartsOn: 7,
  locale: 'en-US',
});

const emit = defineEmits<{
  'update:modelValue': [value: string | null];
}>();

// ---------------------------------------------------------------------------
// State & computed
// ---------------------------------------------------------------------------

const initialSelected = props.modelValue
  ? Temporal.PlainDate.from(props.modelValue)
  : null;

const { state, engine } = useCalendarEngine({
  selectedDate: initialSelected,
  weekStartsOn: props.weekStartsOn,
});

const isOpen = ref(false);
const rootEl = ref<HTMLElement | null>(null);
const popoverEl = ref<HTMLElement | null>(null);
const inputEl = ref<HTMLInputElement | null>(null);
const focusedIso = ref<string | null>(null);

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const YEAR_RANGE = computed(() => {
  const years: number[] = [];
  for (let y = 1900; y <= 2100; y++) years.push(y);
  return years;
});

const weekdayLabels = computed(() => {
  const formatter = new Intl.DateTimeFormat(props.locale, { weekday: 'short' });
  const labels: string[] = [];
  const reference = new Date(2024, 0, 1);
  for (let i = 0; i < 7; i++) {
    const dayIndex = (props.weekStartsOn - 1 + i) % 7;
    const d = new Date(reference);
    d.setDate(reference.getDate() + dayIndex);
    labels.push(formatter.format(d));
  }
  return labels;
});

const inputValue = computed(() => {
  if (!state.value.selected) return '';
  const date = new Date(state.value.selected + 'T00:00:00');
  return new Intl.DateTimeFormat(props.locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
});

// ---------------------------------------------------------------------------
// Watchers
// ---------------------------------------------------------------------------

watch(
  () => props.modelValue,
  (next) => {
    if (next === state.value.selected) return;
    if (next) engine.selectDate(next);
    else engine.clearSelection();
  },
);

watch(
  () => state.value.selected,
  (next) => {
    if (next !== props.modelValue) emit('update:modelValue', next);
  },
);

// ---------------------------------------------------------------------------
// Lifecycle hooks
// ---------------------------------------------------------------------------

onMounted(() => {
  document.addEventListener('mousedown', onDocumentClick);
  document.addEventListener('keydown', onDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentClick);
  document.removeEventListener('keydown', onDocumentKeydown);
});

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

function open() {
  if (isOpen.value) return;
  isOpen.value = true;
  focusedIso.value =
    state.value.selected ??
    state.value.weeks.flat().find((d) => d.isCurrentMonth)?.iso ??
    null;
  nextTick(() => focusCell(focusedIso.value));
}

function close() {
  isOpen.value = false;
  nextTick(() => {
    inputEl.value?.focus();
  });
}

function toggle() {
  isOpen.value ? close() : open();
}

function selectDay(iso: string) {
  engine.selectDate(iso);
  close();
}

function focusCell(iso: string | null) {
  if (!iso) return;
  const el = popoverEl.value?.querySelector<HTMLElement>(`[data-iso="${iso}"]`);
  el?.focus();
}

function shiftFocus(deltaDays: number) {
  if (!focusedIso.value) return;
  const next = Temporal.PlainDate.from(focusedIso.value).add({ days: deltaDays });
  const nextIso = next.toString();
  focusedIso.value = nextIso;

  if (next.year !== state.value.year || next.month !== state.value.month) {
    engine.goToMonth(next.year, next.month);
  }
  nextTick(() => focusCell(nextIso));
}

function onMonthSelect(event: Event) {
  const month = Number((event.target as HTMLSelectElement).value);
  engine.goToMonth(state.value.year, month);
}

function onYearSelect(event: Event) {
  const year = Number((event.target as HTMLSelectElement).value);
  engine.goToMonth(year, state.value.month);
}

function onDocumentClick(event: MouseEvent) {
  if (!isOpen.value) return;
  if (rootEl.value && !rootEl.value.contains(event.target as Node)) close();
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (!isOpen.value) return;
  switch (event.key) {
    case 'Escape':
      event.preventDefault();
      close();
      return;
    case 'Enter':
    case ' ':
      if (focusedIso.value && popoverEl.value?.contains(document.activeElement)) {
        event.preventDefault();
        selectDay(focusedIso.value);
      }
      return;
    case 'ArrowLeft':
      if (popoverEl.value?.contains(document.activeElement)) {
        event.preventDefault();
        shiftFocus(-1);
      }
      return;
    case 'ArrowRight':
      if (popoverEl.value?.contains(document.activeElement)) {
        event.preventDefault();
        shiftFocus(1);
      }
      return;
    case 'ArrowUp':
      if (popoverEl.value?.contains(document.activeElement)) {
        event.preventDefault();
        shiftFocus(-7);
      }
      return;
    case 'ArrowDown':
      if (popoverEl.value?.contains(document.activeElement)) {
        event.preventDefault();
        shiftFocus(7);
      }
      return;
    case 'PageUp':
      event.preventDefault();
      engine.goToPreviousMonth();
      return;
    case 'PageDown':
      event.preventDefault();
      engine.goToNextMonth();
      return;
  }
}

function onInputKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    open();
  }
}
</script>

<template>
  <div ref="rootEl" class="dp-root">
    <input
      ref="inputEl"
      class="dp-input"
      type="text"
      readonly
      :value="inputValue"
      :placeholder="placeholder"
      :aria-expanded="isOpen"
      aria-haspopup="dialog"
      @click="toggle"
      @keydown="onInputKeydown"
    />

    <div
      v-if="isOpen"
      ref="popoverEl"
      class="dp-popover"
      role="dialog"
      aria-modal="false"
      aria-label="Choose date"
    >
      <header class="dp-header">
        <button
          type="button"
          class="dp-nav"
          aria-label="Previous year"
          @click="engine.goToPreviousYear()"
        >
          &laquo;
        </button>
        <button
          type="button"
          class="dp-nav"
          aria-label="Previous month"
          @click="engine.goToPreviousMonth()"
        >
          &lsaquo;
        </button>

        <span class="dp-title" aria-live="polite">
          <select
            class="dp-select"
            :value="state.month"
            aria-label="Month"
            @change="onMonthSelect"
          >
            <option v-for="(name, idx) in MONTH_NAMES" :key="idx" :value="idx + 1">
              {{ name }}
            </option>
          </select>
          <select
            class="dp-select"
            :value="state.year"
            aria-label="Year"
            @change="onYearSelect"
          >
            <option v-for="y in YEAR_RANGE" :key="y" :value="y">{{ y }}</option>
          </select>
        </span>

        <button
          type="button"
          class="dp-nav"
          aria-label="Next month"
          @click="engine.goToNextMonth()"
        >
          &rsaquo;
        </button>
        <button
          type="button"
          class="dp-nav"
          aria-label="Next year"
          @click="engine.goToNextYear()"
        >
          &raquo;
        </button>
      </header>

      <div class="dp-weekdays" role="row">
        <span
          v-for="label in weekdayLabels"
          :key="label"
          class="dp-weekday"
          role="columnheader"
        >
          {{ label }}
        </span>
      </div>

      <div class="dp-grid" role="grid">
        <div
          v-for="(week, weekIndex) in state.weeks"
          :key="weekIndex"
          class="dp-week"
          role="row"
        >
          <button
            v-for="cell in week"
            :key="cell.iso"
            type="button"
            class="dp-day"
            :class="{
              'dp-day--outside': !cell.isCurrentMonth,
              'dp-day--today': cell.isToday,
              'dp-day--selected': cell.isSelected,
            }"
            :data-iso="cell.iso"
            :tabindex="cell.iso === focusedIso ? 0 : -1"
            :aria-selected="cell.isSelected"
            :aria-current="cell.isToday ? 'date' : undefined"
            role="gridcell"
            @click="selectDay(cell.iso)"
            @focus="focusedIso = cell.iso"
          >
            {{ cell.day }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dp-root {
  position: relative;
  display: inline-block;
  font-family: var(--dp-font-family);
  font-size: var(--dp-font-size);
  color: var(--dp-color-fg);
}

.dp-input {
  width: var(--dp-input-width);
  padding: var(--spacing-md) var(--spacing-lg);
  border: 1px solid var(--dp-color-border);
  border-radius: var(--dp-radius);
  background: var(--dp-color-bg);
  color: var(--dp-color-fg);
  font: inherit;
  cursor: pointer;
}

.dp-input:focus {
  outline: var(--outline-width) solid var(--dp-color-accent);
  outline-offset: var(--outline-offset);
}

.dp-popover {
  position: absolute;
  top: calc(100% + var(--dp-spacing));
  left: 0;
  z-index: 50;
  width: var(--dp-popover-width);
  padding: var(--spacing-lg);
  background: var(--dp-color-bg);
  border: 1px solid var(--dp-color-border);
  border-radius: var(--dp-radius);
  box-shadow: var(--dp-shadow);
}

.dp-header {
  display: flex;
  align-items: center;
  gap: var(--dp-spacing);
  margin-bottom: var(--spacing-md);
}

.dp-title {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
}

.dp-select {
  border: none;
  background: transparent;
  color: var(--dp-color-fg);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--dp-radius-sm);
  appearance: none;
  -webkit-appearance: none;
  text-align: center;
}

.dp-select:focus-visible {
  outline: var(--outline-width) solid var(--dp-color-accent);
  outline-offset: var(--outline-offset-sm);
}

.dp-select:hover {
  background: var(--dp-color-hover);
}

.dp-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--dp-button-size);
  height: var(--dp-button-size);
  padding: 0;
  border: none;
  border-radius: var(--dp-radius-sm);
  background: transparent;
  color: var(--dp-color-fg);
  cursor: pointer;
  font-size: var(--font-size-base);
  line-height: 1;
}

.dp-nav:hover {
  background: var(--dp-color-hover);
}

.dp-nav:focus-visible {
  outline: var(--outline-width) solid var(--dp-color-accent);
  outline-offset: var(--outline-offset-sm);
}

.dp-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--dp-button-size);
  height: var(--dp-button-size);
  padding: 0;
  border: none;
  border-radius: var(--dp-radius-sm);
  background: transparent;
  color: var(--dp-color-fg);
  cursor: pointer;
  font-size: var(--font-size-base);
  line-height: 1;
  margin-left: var(--spacing-sm);
}

.dp-close:hover {
  background: var(--dp-color-hover);
}

.dp-close:focus-visible {
  outline: var(--outline-width) solid var(--dp-color-accent);
  outline-offset: var(--outline-offset-sm);
}

.dp-weekdays,
.dp-week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--dp-gap-xs);
}

.dp-weekday {
  text-align: center;
  font-size: var(--dp-font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--dp-color-muted);
  padding: var(--spacing-sm) 0;
  text-transform: capitalize;
}

.dp-grid {
  display: flex;
  flex-direction: column;
  gap: var(--dp-gap-xs);
}

.dp-day {
  aspect-ratio: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--dp-radius-sm);
  background: transparent;
  color: var(--dp-color-fg);
  font: inherit;
  cursor: pointer;
}

.dp-day:hover {
  background: var(--dp-color-hover);
}

.dp-day:focus-visible {
  outline: var(--outline-width) solid var(--dp-color-accent);
  outline-offset: var(--outline-offset-neg);
}

.dp-day--outside {
  color: var(--dp-color-muted);
}

.dp-day--today {
  box-shadow: inset 0 0 0 1px var(--dp-color-today);
}

.dp-day--selected {
  background: var(--dp-color-accent);
  color: var(--dp-color-accent-fg);
}

.dp-day--selected:hover {
  background: var(--dp-color-accent);
}
</style>
