<script setup>
import { onMounted, ref } from 'vue';
import { deleteWorkout, getOptions, listWorkouts } from '../api.js';
import { isLoggedIn } from '../auth.js';
import DataGrid from '../components/DataGrid.vue';

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const workouts = ref([]);
const error = ref('');
const message = ref('');

// A deleted exercise leaves a step with nothing to show but its sets.
const found = (workout) => workout.exercises.map((step) => step.exercise).filter(Boolean);

function describe(step) {
  const amount = step.reps != null ? `${step.reps}` : `${step.duration_seconds}s`;
  return `${step.exercise?.name ?? '(deleted exercise)'} ${step.sets}×${amount}`;
}

// A column listing every distinct value its workout's exercises have.
function combined(key, label, optionsKey, idsOf) {
  const ids = (workout) => [...new Set(found(workout).flatMap(idsOf))].sort((a, b) => a - b);
  const value = (workout) => ids(workout).map((id) => options.value[optionsKey][id]).join(', ');
  return { key, label, value, filter: 'list', options: optionsKey, ids };
}

const columns = [
  { key: 'name', label: 'Name', value: (w) => w.name, filter: 'text', placeholder: 'e.g. leg day' },
  { key: 'exercises', label: 'Exercises', value: (w) => w.exercises.map(describe).join(', '), filter: 'text', placeholder: 'e.g. press' },
  combined('movement', 'Movement', 'movement_types', (e) => [e.movement_type]),
  combined('muscles', 'Muscle groups', 'muscle_groups', (e) => e.muscle_groups),
  combined('body', 'Body type', 'body_types', (e) => [e.body_type]),
  combined('equipment', 'Equipment', 'equipment_types', (e) => [e.equipment]),
  { key: 'sets', label: 'Sets', value: (w) => w.exercises.reduce((total, step) => total + step.sets, 0) },
];

async function refresh() {
  workouts.value = await listWorkouts();
}

async function remove(workout) {
  if (!confirm(`Delete "${workout.name}"?`)) return;
  error.value = '';
  message.value = '';
  try {
    await deleteWorkout(workout._id);
    message.value = `Deleted ${workout.name}.`;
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
  <p v-if="error" class="error">{{ error }}</p>
  <p v-if="message" class="success">{{ message }}</p>

  <DataGrid title="Workouts" :columns="columns" :rows="workouts" :options="options" :actions="isLoggedIn">
    <template #actions="{ row }">
      <button type="button" @click="remove(row)">Delete</button>
    </template>
  </DataGrid>
</template>
