<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { createExercise, deleteExercise, getOptions, listExercises } from '../api.js';
import { isLoggedIn } from '../auth.js';
import { removeFromWorkout } from '../workout.js';

const blank = () => ({ name: '', movement_type: 1, muscle_groups: [], is_compound: false, body_type: 1, equipment: 0, is_stretch: false });

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const form = reactive(blank());
const exercises = ref([]);
const error = ref('');
const message = ref('');
const saving = ref(false);

// value is what the grid shows and sorts by. filter picks the header dropdown:
// 'text' input, 'list' multi-select (matched against ids) or 'flag' true/false.
const yesNo = (value) => (value ? 'Yes' : 'No');
const columns = [
  { key: 'name', label: 'Name', value: (e) => e.name, filter: 'text' },
  { key: 'movement', label: 'Movement', value: (e) => options.value.movement_types[e.movement_type] ?? '', filter: 'list', options: 'movement_types', ids: (e) => [e.movement_type] },
  { key: 'muscles', label: 'Muscle groups', value: (e) => e.muscle_groups.map((id) => options.value.muscle_groups[id]).join(', '), filter: 'list', options: 'muscle_groups', ids: (e) => e.muscle_groups },
  { key: 'body', label: 'Body type', value: (e) => options.value.body_types[e.body_type] ?? '', filter: 'list', options: 'body_types', ids: (e) => [e.body_type] },
  { key: 'equipment', label: 'Equipment', value: (e) => options.value.equipment_types[e.equipment] ?? '', filter: 'list', options: 'equipment_types', ids: (e) => [e.equipment] },
  { key: 'compound', label: 'Compound', value: (e) => yesNo(e.is_compound), filter: 'flag', flag: (e) => e.is_compound },
  { key: 'stretch', label: 'Stretch', value: (e) => yesNo(e.is_stretch), filter: 'flag', flag: (e) => e.is_stretch },
];

const sort = reactive({ key: 'name', direction: 1 }); // 1 ascending, -1 descending

function sortBy(key) {
  sort.direction = sort.key === key ? -sort.direction : 1;
  sort.key = key;
}

const emptyFilter = (column) => (column.filter === 'list' ? [] : '');
const filters = reactive(Object.fromEntries(columns.map((c) => [c.key, emptyFilter(c)])));
const isFiltered = (column) => filters[column.key].length > 0;
const clearFilter = (column) => (filters[column.key] = emptyFilter(column));
const clearAll = () => columns.forEach(clearFilter);

// Within a list any ticked value matches; an exercise must pass every column.
function passes(exercise, column) {
  const selected = filters[column.key];
  if (!selected.length) return true;
  if (column.filter === 'list') return column.ids(exercise).some((id) => selected.includes(id));
  if (column.filter === 'flag') return selected === String(column.flag(exercise));
  return column.value(exercise).toLowerCase().includes(selected.trim().toLowerCase());
}

const filtered = computed(() => exercises.value.filter((e) => columns.every((c) => passes(e, c))));

// Dropdowns are native popovers, so the grid's scroll container can't clip them.
// This puts one under the button that opens it.
function placeDropdown(event, key) {
  const button = event.currentTarget.getBoundingClientRect();
  const dropdown = document.getElementById(`filter-${key}`);
  dropdown.style.top = `${button.bottom + 4}px`;
  dropdown.style.left = `${Math.max(8, Math.min(button.left, window.innerWidth - 228))}px`;
}

// A fixed dropdown would drift away from its column, so close it instead.
const closeDropdowns = () => document.querySelectorAll('.dropdown:popover-open').forEach((d) => d.hidePopover());
const dropdownEvents = ['scroll', 'resize'];
onMounted(() => dropdownEvents.forEach((name) => window.addEventListener(name, closeDropdowns)));
onUnmounted(() => dropdownEvents.forEach((name) => window.removeEventListener(name, closeDropdowns)));

const sorted = computed(() => {
  const { value } = columns.find((column) => column.key === sort.key);
  // Ties fall back to name, ascending.
  return [...filtered.value].sort(
    (a, b) => sort.direction * value(a).localeCompare(value(b)) || a.name.localeCompare(b.name),
  );
});

async function refresh() {
  exercises.value = await listExercises();
}

async function save() {
  error.value = '';
  message.value = '';
  saving.value = true;
  try {
    const created = await createExercise(form);
    Object.assign(form, blank());
    message.value = `Saved ${created.name}.`;
    await refresh();
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}

async function remove(exercise) {
  if (!confirm(`Delete "${exercise.name}"?`)) return;
  error.value = '';
  message.value = '';
  try {
    await deleteExercise(exercise._id);
    removeFromWorkout(exercise._id);
    await refresh();
  } catch (e) {
    error.value = e.message;
  }
}

onMounted(async () => {
  try {
    options.value = await getOptions();
    await refresh();
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <details v-if="isLoggedIn" class="card collapsible">
    <summary>New exercise</summary>
    <form @submit.prevent="save">
      <div class="fields">
        <label>
          Name
          <input v-model="form.name" required maxlength="100" />
        </label>

        <label>
          Movement type
          <select v-model="form.movement_type">
            <option v-for="(label, id) in options.movement_types" :key="id" :value="Number(id)">{{ label }}</option>
          </select>
        </label>

        <label>
          Body type
          <select v-model="form.body_type">
            <option v-for="(label, id) in options.body_types" :key="id" :value="Number(id)">{{ label }}</option>
          </select>
        </label>

        <label>
          Equipment
          <select v-model="form.equipment">
            <option v-for="(label, id) in options.equipment_types" :key="id" :value="Number(id)">{{ label }}</option>
          </select>
        </label>
      </div>

      <fieldset>
        <legend>Muscle groups</legend>
        <label v-for="(label, id) in options.muscle_groups" :key="id" class="check">
          <input v-model="form.muscle_groups" type="checkbox" :value="Number(id)" />
          {{ label }}
        </label>
      </fieldset>

      <label class="check">
        <input v-model="form.is_compound" type="checkbox" />
        Compound exercise
      </label>

      <label class="check">
        <input v-model="form.is_stretch" type="checkbox" />
        Stretch
      </label>

      <div>
        <button type="submit" :disabled="saving">Save exercise</button>
      </div>
    </form>
  </details>
  <p v-if="error" class="error">{{ error }}</p>
  <p v-if="message" class="success">{{ message }}</p>

  <section class="card">
    <h2>Exercises ({{ filtered.length === exercises.length ? exercises.length : `${filtered.length} of ${exercises.length}` }})</h2>
    <div v-if="columns.some(isFiltered)" class="clear-all">
      <button type="button" @click="clearAll">Clear all filters</button>
    </div>
    <div class="grid-wrap">
      <table class="grid">
        <thead>
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              :aria-sort="sort.key === column.key ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined"
            >
              <button type="button" class="sort" @click="sortBy(column.key)">
                {{ column.label }}
                <span aria-hidden="true">{{ sort.key === column.key ? (sort.direction === 1 ? '▲' : '▼') : '' }}</span>
              </button>
              <button
                type="button"
                class="filter"
                :class="{ active: isFiltered(column) }"
                :popovertarget="`filter-${column.key}`"
                :aria-label="`Filter ${column.label}`"
                :title="`Filter ${column.label}`"
                @click="placeDropdown($event, column.key)"
              >
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
                  <path d="M1 2h14L10 8.5V14l-4-2V8.5z" />
                </svg>
              </button>
              <div :id="`filter-${column.key}`" class="dropdown" popover>
                <input
                  v-if="column.filter === 'text'"
                  v-model="filters[column.key]"
                  type="search"
                  placeholder="e.g. press"
                  :aria-label="column.label"
                />
                <template v-else-if="column.filter === 'list'">
                  <label v-for="(label, id) in options[column.options]" :key="id">
                    <input v-model="filters[column.key]" type="checkbox" :value="Number(id)" />
                    {{ label }}
                  </label>
                </template>
                <template v-else>
                  <label v-for="[value, label] in [['', 'Any'], ['true', 'True'], ['false', 'False']]" :key="value">
                    <input v-model="filters[column.key]" type="radio" :value="value" />
                    {{ label }}
                  </label>
                </template>
                <button type="button" :disabled="!isFiltered(column)" @click="clearFilter(column)">Clear</button>
              </div>
            </th>
            <th v-if="isLoggedIn" aria-label="Actions"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="exercise in sorted" :key="exercise._id">
            <td v-for="column in columns" :key="column.key">{{ column.value(exercise) }}</td>
            <td v-if="isLoggedIn" class="actions"><button type="button" @click="remove(exercise)">Delete</button></td>
          </tr>
          <tr v-if="exercises.length && !sorted.length">
            <td :colspan="columns.length + (isLoggedIn ? 1 : 0)" class="muted">No exercises match.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
