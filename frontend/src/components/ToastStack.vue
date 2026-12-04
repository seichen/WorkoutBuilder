<script setup>
import { dismiss, toasts } from '../toast.js';
</script>

<template>
  <!-- Always in the page, so screen readers hear what is added to it. -->
  <div class="toasts" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="t.type" :role="t.type === 'error' ? 'alert' : 'status'">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="8" cy="8" r="6.5" />
          <path v-if="t.type === 'success'" d="M5 8.25 7 10.25 11 6" />
          <path v-else d="M8 4.75v3.5M8 11h.01" />
        </svg>
        <span>{{ t.text }}</span>
        <button type="button" aria-label="Dismiss" @click="dismiss(t.id)">×</button>
        <!-- Runs down over the time the message has left. -->
        <div class="timer" aria-hidden="true" :style="{ animationDuration: `${t.duration}ms` }"></div>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: min(360px, calc(100vw - 2rem));
}
.toast {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.7rem 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-left: 3px solid var(--tone);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}
.success { --tone: var(--success); }
.error { --tone: var(--red); }
/* The global .error class colours text; only the icon takes the tone here. */
.toast.error { color: var(--text); }
.toast svg { flex: none; margin-top: 0.15rem; color: var(--tone); }
.toast span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.toast button { flex: none; padding: 0 0.3rem; line-height: 1.4; color: var(--muted); background: none; border: 0; }

.timer { position: absolute; left: 0; bottom: 0; width: 100%; height: 3px; background: var(--tone); transform-origin: left; animation: countdown linear forwards; }
@keyframes countdown { to { transform: scaleX(0); } }

.toast-enter-active, .toast-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(0.5rem); }
@media (prefers-reduced-motion: reduce) { .toast-enter-active, .toast-leave-active { transition: none; } }
</style>
