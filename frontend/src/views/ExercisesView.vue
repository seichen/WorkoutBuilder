<script setup>
import { onMounted, reactive, ref } from 'vue';
import { createExercise, deleteExercise, getOptions, listExercises } from '../api.js';
import { canChange, isLoggedIn } from '../auth.js';
import DataGrid from '../components/DataGrid.vue';
import { removeExercise } from '../draft.js';

const blank = () => ({ name: '', movement_type: 1, muscle_groups: [], is_compound: false, body_type: 1, equipment: 0, is_stretch: false });

const options = ref({ movement_types: {}, muscle_groups: {}, body_types: {}, equipment_types: {} });
const form = reactive(blank());
const exercises = ref([]);
const error = ref('');
const message = ref('');
const saving = ref(false);

const yesNo = (value) => (value ? 'Yes' : 'No');
const columns = [
  { key: 'name', label: 'Name', value: (e) => e.name, filter: 'text', placeholder: 'e.g. press' },
  { key: 'movement', label: 'Movement', value: (e) => options.value.movement_types[e.movement_type] ?? '', filter: 'list', options: 'movement_types', ids: (e) => [e.movement_type] },
  { key: 'muscles', label: 'Muscle groups', value: (e) => e.muscle_groups.map((id) => options.value.muscle_groups[id]).join(', '), filter: 'list', options: 'muscle_groups', ids: (e) => e.muscle_groups },
  { key: 'body', label: 'Body type', value: (e) => options.value.body_types[e.body_type] ?? '', filter: 'list', options: 'body_types', ids: (e) => [e.body_type] },
  { key: 'equipment', label: 'Equipment', value: (e) => options.value.equipment_types[e.equipment] ?? '', filter: 'list', options: 'equipment_types', ids: (e) => [e.equipment] },
  { key: 'compound', label: 'Compound', value: (e) => yesNo(e.is_compound), filter: 'flag', flag: (e) => e.is_compound },
  { key: 'stretch', label: 'Stretch', value: (e) => yesNo(e.is_stretch), filter: 'flag', flag: (e) => e.is_stretch },
];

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
    removeExercise(exercise._id);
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

  <DataGrid title="Exercises" :columns="columns" :rows="exercises" :options="options" :actions="isLoggedIn">
    <template #actions="{ row }">
      <button v-if="canChange(row)" type="button" @click="remove(row)">Delete</button>
    </template>
  </DataGrid>
</template>
