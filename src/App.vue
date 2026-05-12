<script setup lang="ts">
import { ref } from 'vue';
import DatePicker from './components/DatePicker.vue';

const selected = ref<string | null>(null);
</script>

<template>
  <main class="page">
    <section class="card">
      <h1>Headless Date Picker</h1>
      
      <label class="field">
        <span>Pick a date</span>
        <DatePicker v-model="selected" />
      </label>

      <p class="result">
        Selected Date (ISO): <code>{{ selected ?? 'null' }}</code>
      </p>
    </section>
  </main>
</template>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--app-color-bg);
  color: var(--app-color-text);
  font-family: var(--font-family-base);
}

.page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--spacing-2xl);
}

.card {
  width: min(28rem, 100%);
  padding: var(--spacing-2xl);
  background: var(--app-color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}

.card h1 {
  margin-top: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.lead {
  color: var(--app-color-subtle);
  font-size: var(--font-size-sm);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin: var(--spacing-xl) 0 var(--spacing-lg);
  font-weight: var(--font-weight-medium);
}

.result {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--app-color-muted);
}

.result code {
  background: var(--app-color-code-bg);
  padding: var(--spacing-xs) var(--spacing-md);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
}
</style>
