<script setup>
import { computed, onMounted, ref } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { getOptions, getWorkout, updateWorkout } from '../api.js';
import { canChange, isLoggedIn } from '../auth.js';
import ExercisePickerModal from '../components/ExercisePickerModal.vue';
import StepCards from '../components/StepCards.vue';
import { DEFAULTS, newKey, replace } from '../draft.js';
import { toast } from '../toast.js';

const MAX_STEPS = 50; // as in backend/src/models/Workout.js

const route = useRoute();
const router = useRouter();

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const name = ref('');
const items = ref(null); // null until loaded
const dropped = ref(0); // steps whose exercise has since been deleted
const error = ref('');
const saving = ref(false);
// While the search modal is open: { item } to change a card's exercise, or {} to add one.
const picking = ref(null);

const payload = () => ({
  name: name.value,
  exercises: items.value.map(({ exercise, sets, reps, duration_seconds, rest_seconds }) => ({ exercise, sets, reps, duration_seconds, rest_seconds })),
});

// What was loaded, to tell whether there is anything to lose.
let original = '';
const dirty = computed(() => items.value !== null && JSON.stringify(payload()) !== original);

const typeOf = (exercise) => options.value.movement_types[exercise.movement_type];
const isCardio = (item) => typeOf(item) === 'cardio';

// The reps, or time, a step of this exercise starts with.
function defaultsFor(exercise) {
  const type = typeOf(exercise);
  if (exercise.is_stretch) return DEFAULTS.warmup;
  if (type === 'cardio') return DEFAULTS.cardio;
  if (type === 'static') return { sets: 3, duration_seconds: 30, rest_seconds: 60 };
  return DEFAULTS.accessory;
}

// Push and pull use reps, static and cardio use time, and dynamic may use either.
function pick(exercise) {
  const { item } = picking.value;
  const defaults = defaultsFor(exercise);
  if (!item) {
    const added = { key: newKey(), ...defaults };
    replace(added, exercise);
    items.value.push(added);
    return;
  }
  replace(item, exercise);
  const type = typeOf(exercise);
  if ((type === 'push' || type === 'pull') && item.reps === undefined) {
    delete item.duration_seconds;
    item.reps = DEFAULTS.accessory.reps;
  } else if ((type === 'static' || type === 'cardio') && item.duration_seconds === undefined) {
    delete item.reps;
    item.duration_seconds = defaults.duration_seconds;
  }
}

async function save() {
  saving.value = true;
  try {
    await updateWorkout(route.params.id, payload());
    toast.success(`Saved “${name.value}”.`);
    original = JSON.stringify(payload()); // so leaving doesn't ask
    router.push('/workouts');
  } catch (e) {
    toast.error(e.message);
  } finally {
    saving.value = false;
  }
}

// Logging out leaves without asking.
onBeforeRouteLeave(() => !isLoggedIn.value || !dirty.value || confirm('Discard your changes?'));

onMounted(async () => {
  try {
    const [loadedOptions, workout] = await Promise.all([getOptions(), getWorkout(route.params.id)]);
    if (!canChange(workout)) {
      error.value = 'You can only edit workouts you created.';
      return;
    }
    options.value = loadedOptions;
    name.value = workout.name;
    const kept = workout.exercises.filter((step) => step.exercise);
    dropped.value = workout.exercises.length - kept.length;
    const steps = kept.map(({ exercise, ...step }) => ({
      ...step,
      key: newKey(),
      exercise: exercise._id,
      name: exercise.name,
      movement_type: exercise.movement_type,
    }));
    items.value = steps;
    original = JSON.stringify(payload());
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <div class="editor">
    <h2>Edit workout</h2>

    <template v-if="error">
      <p class="error" role="alert">{{ error }}</p>
      <RouterLink to="/workouts">Back to workouts</RouterLink>
    </template>
    <p v-else-if="!items" class="muted">Loading…</p>

    <form v-else @submit.prevent="save">
      <label>
        Workout name
        <input v-model="name" required maxlength="100" />
      </label>

      <p v-if="dropped" class="warning">
        {{ dropped === 1 ? '1 step used a deleted exercise' : `${dropped} steps used deleted exercises` }} and will be removed when you save.
      </p>

      <StepCards :items="items" :options="options" :minutes="isCardio" @pick="picking = { item: $event }" />

      <button type="button" class="add" :disabled="items.length >= MAX_STEPS" aria-haspopup="dialog" @click="picking = {}">+ Add exercise</button>

      <div class="footer">
        <button type="button" @click="router.push('/workouts')">Cancel</button>
        <button type="submit" :disabled="!items.length || saving">Save changes</button>
      </div>
    </form>

    <ExercisePickerModal
      v-if="picking"
      :current="picking.item?.exercise"
      :options="options"
      @pick="pick"
      @close="picking = null"
    />
  </div>
</template>

<style scoped>
.editor { max-width: 760px; margin: 0 auto; }
input { height: 2.25rem; }
.warning { padding: 0.6rem 0.75rem; border: 1px solid var(--warning-border); border-radius: var(--radius); color: var(--warning); }
.add { width: 100%; margin: 0.5rem 0 1.5rem; color: var(--accent); background: none; border-color: var(--accent); border-style: dashed; }
.footer { display: flex; justify-content: space-between; gap: 0.75rem; }
.footer button[type='submit'] { min-width: 10rem; padding: 0.45rem 1rem; }
</style>
