import { onUnmounted, readonly, ref, type Ref } from 'vue';
import { CalendarEngine } from '../engine';
import type { CalendarEngineOptions, CalendarState } from '../engine';

export function useCalendarEngine(options: CalendarEngineOptions = {}): {
  state: Readonly<Ref<CalendarState>>;
  engine: CalendarEngine;
} {
  const engine = new CalendarEngine(options);
  const state = ref<CalendarState>(engine.getState());

  const unsubscribe = engine.subscribe((next) => {
    state.value = next;
  });

  onUnmounted(unsubscribe);

  return {
    state: readonly(state) as Readonly<Ref<CalendarState>>,
    engine,
  };
}
