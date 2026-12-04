<script setup>
import { onMounted, ref } from 'vue';
import { deleteWorkout, getOptions, listWorkouts } from '../api.js';
import { canChange, isLoggedIn } from '../auth.js';
import DataGrid from '../components/DataGrid.vue';
import { toast } from '../toast.js';

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const workouts = ref([]);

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
  // Warm-up and cool-down stretches are left out of the list.
  { key: 'exercises', label: 'Exercises', value: (w) => w.exercises.filter((step) => !step.exercise?.is_stretch).map(describe).join('\n'), lines: true, filter: 'text', placeholder: 'e.g. press' },
  combined('movement', 'Movement', 'movement_types', (e) => [e.movement_type]),
  combined('muscles', 'Muscle groups', 'muscle_groups', (e) => e.muscle_groups),
  combined('body', 'Body type', 'body_types', (e) => [e.body_type]),
  combined('equipment', 'Equipment', 'equipment_types', (e) => [e.equipment]),];

async function refresh() {
  workouts.value = await listWorkouts();
}

async function remove(workout) {
  if (!confirm(`Delete "${workout.name}"?`)) return;
  try {
    await deleteWorkout(workout._id);
    toast.success(`Deleted ${workout.name}.`);
    await refresh();
  } catch (e) {
    toast.error(e.message);
  }
}

onMounted(async () => {
  try {
    options.value = await getOptions();
    await refresh();
  } catch (e) {
    toast.error(e.message);
  }
});
</script>

<template>
  <DataGrid title="Workouts" :columns="columns" :rows="workouts" :options="options" :actions="isLoggedIn" cards>
    <template #actions="{ row }">
      <div class="row-actions">
        <RouterLink class="play" :to="`/workouts/${row._id}/play`" :aria-label="`Play ${row.name}`" title="Play">
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
            <path d="M3 1.5v13L14 8z" />
          </svg>
        </RouterLink>
        <button v-if="canChange(row)" type="button" @click="remove(row)">Delete</button>
      </div>
    </template>
  </DataGrid>
</template>

<style scoped>
.row-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.play { display: grid; place-items: center; width: 2.25rem; color: var(--on-primary); background: var(--primary); border-radius: var(--radius); }
.play:hover { background: var(--primary-hover); }
.play:only-child { height: 2rem; }

@media (max-width: 600px) {
  .row-actions > * { flex: 1; min-height: 2.75rem; }
}
</style>
