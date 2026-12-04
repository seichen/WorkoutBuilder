<script setup>
import { onMounted, reactive, ref } from 'vue';
import { createExercise, deleteExercise, getOptions, listExercises } from '../api.js';
import { removeFromWorkout } from '../workout.js';

const blank = () => ({ name: '', movement_type: 1, muscle_groups: [], is_compound: false, body_type: 1, equipment: 0, is_stretch: false });

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const form = reactive(blank());
const exercises = ref([]);
const error = ref('');
const message = ref('');
const saving = ref(false);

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
  <div class="columns">
    <section class="card">
      <h2>New exercise</h2>
      <form @submit.prevent="save">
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

        <fieldset>
          <legend>Muscle groups</legend>
          <label v-for="(label, id) in options.muscle_groups" :key="id" class="check">
            <input v-model="form.muscle_groups" type="checkbox" :value="Number(id)" />
            {{ label }}
          </label>
        </fieldset>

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
      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="message" class="success">{{ message }}</p>
    </section>

    <section class="card">
      <h2>In the database ({{ exercises.length }})</h2>
      <ul class="list">
        <li v-for="exercise in exercises" :key="exercise._id">
          <div>
            <strong>{{ exercise.name }}</strong>
            <div class="muted">
              {{ options.movement_types[exercise.movement_type] }} · {{ exercise.is_compound ? 'compound' : 'isolation' }} ·
              {{ exercise.muscle_groups.map((id) => options.muscle_groups[id]).join(', ') }}
            </div>
          </div>
          <button type="button" @click="remove(exercise)">Delete</button>
        </li>
      </ul>
    </section>
  </div>
</template>
