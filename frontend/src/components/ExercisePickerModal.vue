<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { listExercises } from '../api.js';

const props = defineProps({
  // The ids that may be picked, or null for every exercise. Filtering only ever narrows these down.
  allowed: { type: Array, default: null },
  // The id of the exercise being replaced, if any.
  current: { type: String, default: '' },
  // What the options request returns: lists of { id: label }.
  options: { type: Object, required: true },
});
const emit = defineEmits(['pick', 'close']);

// One multi-select per enum on an exercise. ids is the values an exercise has for it.
const ENUMS = [
  { key: 'movement', title: 'Movement type', options: 'movement_types', ids: (e) => [e.movement_type] },
  { key: 'muscles', title: 'Muscle groups', options: 'muscle_groups', ids: (e) => e.muscle_groups },
  { key: 'body', title: 'Body type', options: 'body_types', ids: (e) => [e.body_type] },
  { key: 'equipment', title: 'Equipment', options: 'equipment_types', ids: (e) => [e.equipment] },
];

const dialog = ref(null);
const exercises = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');
const compound = ref(''); // '' any, 'true' or 'false'
const selected = reactive(Object.fromEntries(ENUMS.map((f) => [f.key, []])));

// Only values that some exercise here has. A filter with one value can't narrow anything, so it is left out.
const groups = computed(() =>
  ENUMS.map((filter) => {
    const present = new Set(exercises.value.flatMap(filter.ids));
    const items = Object.entries(props.options[filter.options] ?? {})
      .map(([id, label]) => ({ id: Number(id), label }))
      .filter((item) => present.has(item.id));
    return { ...filter, items };
  }).filter((group) => group.items.length > 1),
);

const hasCompoundChoice = computed(() => new Set(exercises.value.map((e) => e.is_compound)).size > 1);

// Within a filter any ticked value matches; an exercise must pass every filter.
const results = computed(() => {
  const text = search.value.trim().toLowerCase();
  return exercises.value.filter(
    (e) =>
      e.name.toLowerCase().includes(text) &&
      (!compound.value || compound.value === String(e.is_compound)) &&
      ENUMS.every((f) => !selected[f.key].length || f.ids(e).some((id) => selected[f.key].includes(id))),
  );
});

const isFiltered = computed(() => search.value || compound.value || ENUMS.some((f) => selected[f.key].length));

function clearAll() {
  search.value = '';
  compound.value = '';
  ENUMS.forEach((f) => (selected[f.key] = []));
}

function details(exercise) {
  const { muscle_groups, equipment_types } = props.options;
  return [exercise.muscle_groups.map((id) => muscle_groups?.[id]).join(', '), equipment_types?.[exercise.equipment]]
    .filter(Boolean)
    .join(' · ');
}

function pick(exercise) {
  emit('pick', exercise);
  dialog.value.close();
}

// Only a press that starts on the backdrop closes, so dragging out of the search box doesn't.
function pressed(event) {
  if (event.target === dialog.value) dialog.value.close();
}

// Enter picks the only match.
function entered() {
  if (results.value.length === 1) pick(results.value[0]);
}

onMounted(async () => {
  dialog.value.showModal();
  try {
    const allowed = props.allowed && new Set(props.allowed);
    const all = await listExercises();
    exercises.value = allowed ? all.filter((e) => allowed.has(e._id)) : all;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <dialog ref="dialog" class="picker" aria-labelledby="picker-title" @mousedown="pressed" @close="emit('close')">
    <div class="picker-body">
      <div class="picker-head">
        <h2 id="picker-title">Choose an exercise</h2>
        <button type="button" class="close" aria-label="Close" @click="dialog.close()">×</button>
      </div>

      <div class="search">
        <input v-model="search" type="search" placeholder="Search by name" aria-label="Search by name" autofocus @keydown.enter.prevent="entered" />
      </div>

      <div class="scroll">
        <div class="filters">
          <fieldset v-for="group in groups" :key="group.key">
            <legend>{{ group.title }}</legend>
            <div class="chips">
              <label v-for="item in group.items" :key="item.id" class="chip">
                <input v-model="selected[group.key]" type="checkbox" :value="item.id" />
                <span>{{ item.label }}</span>
              </label>
            </div>
          </fieldset>

          <fieldset v-if="hasCompoundChoice">
            <legend>Compound</legend>
            <div class="chips">
              <label v-for="[value, label] in [['', 'any'], ['true', 'yes'], ['false', 'no']]" :key="value" class="chip">
                <input v-model="compound" type="radio" name="picker-compound" :value="value" />
                <span>{{ label }}</span>
              </label>
            </div>
          </fieldset>
        </div>

        <div class="count">
          <span class="muted" role="status">{{ loading ? 'Loading…' : `${results.length} of ${exercises.length}` }}</span>
          <button v-if="isFiltered" type="button" @click="clearAll">Clear all filters</button>
        </div>

        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-else-if="!loading && !results.length" class="muted empty">No exercises match.</p>

        <ul class="results">
          <li v-for="exercise in results" :key="exercise._id">
            <button type="button" :aria-current="exercise._id === current || undefined" @click="pick(exercise)">
              <span class="result-name">{{ exercise.name }}</span>
              <span class="muted">{{ details(exercise) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
/* A fixed height, so the modal doesn't jump around as the results change. */
.picker {
  width: min(640px, calc(100vw - 2rem));
  height: min(720px, calc(100dvh - 2rem));
  padding: 0;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
}
.picker::backdrop { background: var(--backdrop); }
.picker-body { display: flex; flex-direction: column; height: 100%; }

.picker-head { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 1rem; }
.picker-head h2 { margin: 0; font-size: 1rem; }
.close { padding: 0 0.6rem; font-size: 1.4rem; color: var(--red); background: none; border: 0; }

.search { padding: 0 1rem 0.75rem; border-bottom: 1px solid var(--border); }
.search input { margin: 0; height: 2.25rem; }

.scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0.75rem 1rem 1rem; }

.filters fieldset { border: 0; padding: 0; margin: 0 0 0.6rem; }
.filters legend { padding: 0; margin-bottom: 0.25rem; color: var(--muted); font-size: 0.75rem; }
.filters .chips { gap: 0.35rem; }
.filters .chip span { min-width: 0; padding: 0.2rem 0.7rem; }

.count { display: flex; justify-content: space-between; align-items: center; min-height: 2rem; margin-bottom: 0.5rem; }
.empty { text-align: center; }

.results { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.35rem; }
.results button { display: block; width: 100%; padding: 0.5rem 0.75rem; text-align: left; background: var(--bg); }
.results button[aria-current] { border-color: var(--accent); }
.result-name { display: block; }
.results .muted { display: block; font-size: 0.75rem; font-weight: 400; text-transform: capitalize; }
</style>
