<script setup>
import { computed, onMounted, ref } from 'vue';
import { generateWorkout, getOptions, saveWorkout } from '../api.js';
import ExercisePickerModal from '../components/ExercisePickerModal.vue';
import StepCards from '../components/StepCards.vue';
import { add, draft, replace, setPlan } from '../draft.js';
import { toast } from '../toast.js';

// Which movement types each goal can use. The server checks these too.
const GOALS = {
  strength: { label: 'Strength', movements: ['push', 'pull', 'dynamic'] },
  cardio: { label: 'Cardio', movements: ['cardio', 'dynamic'] },
};

const options = ref({ movement_types: {}, body_types: {}, equipment_types: {} });
const generating = ref(false);
const saving = ref(false);

const choices = draft.choices;
const plan = computed(() => draft.plan);

const entries = (list) => Object.entries(list).map(([id, label]) => ({ id: Number(id), label }));

const groups = computed(() => [
  { key: 'body_types', title: 'Body type', items: entries(options.value.body_types) },
  { key: 'equipment_types', title: 'Equipment', items: entries(options.value.equipment_types) },
  {
    key: 'movement_types',
    title: 'Movement type',
    hint: 'optional',
    items: entries(options.value.movement_types).filter((m) => GOALS[choices.goal].movements.includes(m.label)),
  },
]);

const ready = computed(() => choices.body_types.length && choices.equipment_types.length);
const exerciseCount = computed(() => plan.value?.sections.reduce((sum, s) => sum + s.items.length, 0) ?? 0);

// Movement types differ between goals, so a change of goal clears them.
const goalChanged = () => (choices.movement_types = []);

async function generate() {
  generating.value = true;
  try {
    const result = await generateWorkout(choices);
    setPlan(result, `${GOALS[choices.goal].label} workout`);
  } catch (e) {
    toast.error(e.message);
  } finally {
    generating.value = false;
  }
}

// Drops the workout and shows the generator again. The choices are kept in the draft.
function startOver() {
  draft.plan = null;
  window.scrollTo(0, 0);
}

function clock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes}:${String(rest).padStart(2, '0')} min` : `${minutes} min`;
}

// Stretches and cardio show their total time, lifts how many there are.
function summary(section) {
  if (section.pool === 'stretch' || section.pool === 'cardio') {
    return clock(section.items.reduce((sum, i) => sum + (Number(i.duration_seconds) || 0) * (Number(i.sets) || 0), 0));
  }
  return `${section.items.length} ${section.items.length === 1 ? 'exercise' : 'exercises'}`;
}

// The card whose exercise is being changed, while the search modal is open.
const picking = ref(null);

async function save() {
  saving.value = true;
  const { name, sections } = plan.value;
  const exercises = sections
    .flatMap((section) => section.items)
    .map(({ exercise, sets, reps, duration_seconds, rest_seconds }) => ({ exercise, sets, reps, duration_seconds, rest_seconds }));
  try {
    await saveWorkout({ name, exercises });
    toast.success(`Saved “${name}”.`);
    draft.plan = null; // so it can't be saved twice
  } catch (e) {
    toast.error(e.message);
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  try {
    options.value = await getOptions();
  } catch (e) {
    toast.error(e.message);
  }
});
</script>

<template>
  <div class="generator" :class="{ centered: !plan }">
    <form v-if="!plan" class="card" @submit.prevent="generate">
      <h2>Generate a workout</h2>

      <fieldset>
        <legend>Goal</legend>
        <div class="chips">
          <label v-for="(goal, key) in GOALS" :key="key" class="chip">
            <input v-model="choices.goal" type="radio" name="goal" :value="key" @change="goalChanged" />
            <span>{{ goal.label }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset v-for="group in groups" :key="group.key">
        <legend>
          {{ group.title }}
          <span v-if="group.hint" class="muted">({{ group.hint }})</span>
        </legend>
        <div class="chips">
          <label v-for="item in group.items" :key="item.id" class="chip">
            <input v-model="choices[group.key]" type="checkbox" :value="item.id" />
            <span>{{ item.label }}</span>
          </label>
        </div>
      </fieldset>

      <div class="footer">
        <span class="muted">{{ ready ? '' : 'Pick at least one body type and one equipment option.' }}</span>
        <button type="submit" :disabled="!ready || generating">Generate</button>
      </div>
    </form>

    <form v-else class="preview" @submit.prevent="save">
      <div class="details">
        <label>
          Workout name
          <input v-model="plan.name" required maxlength="100" />
        </label>
      </div>

      <ul v-if="plan.warnings.length" class="warnings">
        <li v-for="warning in plan.warnings" :key="warning">{{ warning }}</li>
      </ul>

      <section v-for="section in plan.sections" :key="section.key">
        <div class="section-head">
          <h3>{{ section.title }}</h3>
          <span class="muted">{{ summary(section) }}</span>
        </div>

        <StepCards
          :items="section.items"
          :options="options"
          :minutes="() => section.key === 'cardio'"
          @pick="picking = { item: $event, section }"
        />

        <button type="button" class="add" :disabled="!plan.pools[section.pool].length" @click="add(section)">+ Add exercise</button>
      </section>

      <div class="footer">
        <button type="button" @click="startOver">Start over</button>
        <button type="submit" :disabled="!exerciseCount || saving">Save workout</button>
      </div>
    </form>

    <ExercisePickerModal
      v-if="picking && plan"
      :allowed="plan.pools[picking.section.pool].map((e) => e._id)"
      :current="picking.item.exercise"
      :options="options"
      @pick="replace(picking.item, $event)"
      @close="picking = null"
    />
  </div>
</template>

<style scoped>
.generator { max-width: 760px; margin: 0 auto; }
/* With no workout yet, the card sits in the middle of the screen, below the header. */
.centered { display: flex; flex-direction: column; justify-content: center; min-height: calc(100dvh - 8rem); }

fieldset { border: 0; padding: 0; margin: 0 0 1rem; }
legend { padding: 0; margin-bottom: 0.4rem; font-weight: 600; }

.footer { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
.footer .muted { flex: 1; text-align: right; }
.footer button[type='submit'] { min-width: 10rem; padding: 0.45rem 1rem; }

.details { margin-bottom: 0.5rem; }
.details input { height: 2.25rem; }

.warnings { margin: 0 0 1rem; padding: 0.6rem 0.75rem 0.6rem 1.75rem; border: 1px solid var(--warning-border); border-radius: var(--radius); color: var(--warning); }

section { margin-bottom: 1.5rem; }
.section-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.5rem; }
.section-head h3 { margin: 0; font-size: 1rem; color: var(--accent); }
.section-head .muted { padding: 0 0.6rem; color: var(--accent); background: var(--accent-tint); border-radius: var(--radius); }

.add { width: 100%; margin-top: 0.5rem; color: var(--accent); background: none; border-color: var(--accent); border-style: dashed; }
</style>
