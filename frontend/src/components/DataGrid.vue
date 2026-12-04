<script setup>
import { computed, onMounted, onUnmounted, reactive } from 'vue';

const props = defineProps({
  title: { type: String, required: true },
  // { key, label, value, lines?, filter?, placeholder?, options?, ids?, flag? }
  // lines shows each newline in the value as a line break.
  // value is what the grid shows and sorts by. filter picks the header dropdown:
  // 'text' input, 'list' multi-select (matched against ids) or 'flag' true/false.
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
  // Lists of { id: label } that 'list' filters choose from, named by column.options.
  options: { type: Object, required: true },
  actions: { type: Boolean, default: false }, // adds a last column, filled by the "actions" slot
  cards: { type: Boolean, default: false }, // on phones, each row becomes a card
});

const sort = reactive({ key: 'name', direction: 1 }); // 1 ascending, -1 descending

function sortBy(key) {
  sort.direction = sort.key === key ? -sort.direction : 1;
  sort.key = key;
}

const emptyFilter = (column) => (column.filter === 'list' ? [] : '');
const filters = reactive(Object.fromEntries(props.columns.map((c) => [c.key, emptyFilter(c)])));
const isFiltered = (column) => filters[column.key].length > 0;
const clearFilter = (column) => (filters[column.key] = emptyFilter(column));
const clearAll = () => props.columns.forEach(clearFilter);

// Within a list any ticked value matches; a row must pass every column.
function passes(row, column) {
  const selected = filters[column.key];
  if (!selected.length) return true;
  if (column.filter === 'list') return column.ids(row).some((id) => selected.includes(id));
  if (column.filter === 'flag') return selected === String(column.flag(row));
  return String(column.value(row)).toLowerCase().includes(selected.trim().toLowerCase());
}

const filtered = computed(() => props.rows.filter((row) => props.columns.every((c) => passes(row, c))));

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
  const { value } = props.columns.find((column) => column.key === sort.key);
  // numeric, so that 9 sorts before 10. Ties fall back to name, ascending.
  const compare = (a, b) => String(value(a)).localeCompare(String(value(b)), undefined, { numeric: true });
  return [...filtered.value].sort((a, b) => sort.direction * compare(a, b) || a.name.localeCompare(b.name));
});
</script>

<template>
  <section class="card" :class="{ 'as-cards': cards }">
    <div class="title-bar">
      <h2>{{ title }} ({{ filtered.length === rows.length ? rows.length : `${filtered.length} of ${rows.length}` }})</h2>
      <button v-if="columns.some(isFiltered)" type="button" @click="clearAll">Clear all filters</button>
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
              <template v-if="column.filter">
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
                    :placeholder="column.placeholder"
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
              </template>
            </th>
            <th v-if="actions" class="actions" aria-label="Actions"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in sorted" :key="row._id">
            <td
              v-for="column in columns"
              :key="column.key"
              :class="{ title: column.key === 'name', lines: column.lines }"
              :data-label="column.label"
            >{{ column.value(row) }}</td>
            <td v-if="actions" class="actions"><slot name="actions" :row="row" /></td>
          </tr>
          <tr v-if="rows.length && !sorted.length">
            <td :colspan="columns.length + (actions ? 1 : 0)" class="muted">No {{ title.toLowerCase() }} match.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
