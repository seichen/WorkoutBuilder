<script setup>
// The editable list of a workout's steps. The list is changed in place.
import { move } from '../draft.js';

const props = defineProps({
  // { key, name, movement_type, sets, reps or duration_seconds, rest_seconds }
  items: { type: Array, required: true },
  // What the options request returns: lists of { id: label }.
  options: { type: Object, required: true },
  // Whether an item's time is edited in minutes rather than seconds.
  minutes: { type: Function, required: true },
});
// The item whose exercise the user wants to change.
const emit = defineEmits(['pick']);

const isTimed = (item) => item.duration_seconds !== undefined;
const unit = (item) => (props.minutes(item) ? 60 : 1);

function setDuration(item, event) {
  const value = event.target.valueAsNumber;
  item.duration_seconds = Number.isNaN(value) ? '' : Math.round(value * unit(item));
}
</script>

<template>
  <ol class="cards">
    <li v-for="(item, index) in items" :key="item.key" class="exercise">
      <div class="arrows">
        <button type="button" :disabled="index === 0" :aria-label="`Move ${item.name} up`" @click="move({ items }, index, -1)">↑</button>
        <button type="button" :disabled="index === items.length - 1" :aria-label="`Move ${item.name} down`" @click="move({ items }, index, 1)">↓</button>
      </div>

      <div class="name">
        <span class="type">{{ options.movement_types[item.movement_type] ?? 'Exercise' }}</span>
        <button type="button" class="change" aria-haspopup="dialog" :aria-label="`Change ${item.name}`" @click="emit('pick', item)">
          <span>{{ item.name }}</span>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
        </button>
      </div>

      <div class="numbers">
        <label>
          <span>Sets</span>
          <input v-model.number="item.sets" type="number" min="1" step="1" required />
        </label>
        <label v-if="isTimed(item)">
          <span>{{ unit(item) === 60 ? 'Minutes' : 'Seconds' }}</span>
          <input
            :value="item.duration_seconds === '' ? '' : item.duration_seconds / unit(item)"
            type="number"
            :min="1 / unit(item)"
            step="any"
            required
            @input="setDuration(item, $event)"
          />
        </label>
        <label v-else>
          <span>Reps</span>
          <input v-model.number="item.reps" type="number" min="1" step="1" required />
        </label>
        <label>
          <span>Rest (s)</span>
          <input v-model.number="item.rest_seconds" type="number" min="0" step="1" required />
        </label>
      </div>

      <button type="button" class="remove danger" :aria-label="`Remove ${item.name}`" title="Remove" @click="items.splice(index, 1)">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }

/* Fixed column widths, so the same controls line up from card to card. */
.exercise {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 15rem 2rem;
  grid-template-areas: 'arrows name numbers remove';
  align-items: end;
  gap: 0.75rem;
  padding: 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius);
}
.exercise label { margin: 0; }
.exercise label > span, .type { display: block; margin-bottom: 0.25rem; color: var(--muted); font-size: 0.75rem; }
.type { text-transform: capitalize; }
.exercise input { height: 2.25rem; margin: 0; }
.exercise input { padding: 0 0.5rem; }

.arrows { grid-area: arrows; align-self: center; display: grid; gap: 0.25rem; }
.arrows button { width: 2rem; height: 1.6rem; padding: 0; line-height: 1; }
.arrows button:not(:disabled) { color: var(--accent); background: var(--accent-tint); border-color: var(--accent); }
.arrows button:hover:not(:disabled) { color: var(--on-primary); background: var(--primary); }
.name { grid-area: name; min-width: 0; }
.change { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; width: 100%; height: 2.25rem; font-weight: 400; text-align: left; background: var(--field); }
.change span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.change svg { flex: none; color: var(--accent); }
.numbers { grid-area: numbers; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
.remove { grid-area: remove; align-self: center; display: grid; place-items: center; width: 2rem; height: 2.25rem; padding: 0; }

/* Narrow screens put the numbers on their own row. */
@media (max-width: 640px) {
  .exercise {
    grid-template-columns: 2rem minmax(0, 1fr) 2rem;
    grid-template-areas:
      'arrows name remove'
      'arrows numbers remove';
  }
  /* Further apart, so a thumb doesn't hit the wrong arrow. */
  .arrows { gap: 1rem; }
}
</style>
