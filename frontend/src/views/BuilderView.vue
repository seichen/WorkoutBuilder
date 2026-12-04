<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { getOptions, listExercises } from '../api.js';
import { addToWorkout, isInWorkout, move, removeFromWorkout, workout } from '../workout.js';

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const filters = reactive({ name: '', movement_types: '', muscle_groups: [], is_compound: '' });
const results = ref([]);
const error = ref('');
const loading = ref(true);

let latest = 0;

async function search() {
  const requestId = ++latest;
  try {
    const found = await listExercises(filters);
    if (requestId !== latest) return; // a newer search has started
    results.value = found;
    error.value = '';
  } catch (e) {
    if (requestId !== latest) return;
    results.value = [];
    error.value = e.message;
  }
  loading.value = false;
}

function clearFilters() {
  Object.assign(filters, { name: '', movement_types: '', muscle_groups: [], is_compound: '' });
}

watch(filters, search);

onMounted(async () => {
  search();
  try {
    options.value = await getOptions();
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <div class="columns">
    <section class="card">
      <h2>Find exercises</h2>

      <label>
        Name
        <input v-model="filters.name" type="search" placeholder="e.g. press" />
      </label>

      <div class="row">
        <label>
          Movement type
          <select v-model="filters.movement_types">
            <option value="">Any</option>
            <option v-for="(label, id) in options.movement_types" :key="id" :value="Number(id)">{{ label }}</option>
          </select>
        </label>
        <label>
          Compound
          <select v-model="filters.is_compound">
            <option value="">Any</option>
            <option value="true">Compound only</option>
            <option value="false">Isolation only</option>
          </select>
        </label>
      </div>

      <fieldset>
        <legend>Muscle groups (matches any selected)</legend>
        <label v-for="(label, id) in options.muscle_groups" :key="id" class="check">
          <input v-model="filters.muscle_groups" type="checkbox" :value="Number(id)" />
          {{ label }}
        </label>
      </fieldset>

      <button type="button" @click="clearFilters">Clear filters</button>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-else-if="loading" class="muted">Loading…</p>
      <p v-else-if="results.length === 0" class="muted">No exercises match.</p>

      <ul class="list">
        <li v-for="exercise in results" :key="exercise._id">
          <div>
            <strong>{{ exercise.name }}</strong>
            <div class="muted">
              {{ options.movement_types[exercise.movement_type] }} · {{ exercise.is_compound ? 'compound' : 'isolation' }} ·
              {{ exercise.muscle_groups.map((id) => options.muscle_groups[id]).join(', ') }}
            </div>
          </div>
          <button type="button" :disabled="isInWorkout(exercise._id)" @click="addToWorkout(exercise)">
            {{ isInWorkout(exercise._id) ? 'Added' : 'Add' }}
          </button>
        </li>
      </ul>
    </section>

    <section class="card">
      <h2>Your workout</h2>
      <p v-if="workout.length === 0" class="muted">Add exercises from the list to start.</p>

      <ol class="list">
        <li v-for="(item, index) in workout" :key="item._id">
          <strong>{{ index + 1 }}. {{ item.name }}</strong>
          <div class="controls">
            <input v-model.number="item.sets" type="number" min="1" aria-label="Sets" /> sets ×
            <input v-model.number="item.reps" type="number" min="1" aria-label="Reps" /> reps
            <button type="button" :disabled="index === 0" aria-label="Move up" @click="move(index, -1)">↑</button>
            <button type="button" :disabled="index === workout.length - 1" aria-label="Move down" @click="move(index, 1)">↓</button>
            <button type="button" @click="removeFromWorkout(item._id)">Remove</button>
          </div>
        </li>
      </ol>

      <button v-if="workout.length" type="button" @click="workout.splice(0)">Clear workout</button>
    </section>
  </div>
</template>
