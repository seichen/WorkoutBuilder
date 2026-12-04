<script setup>
import { computed, onMounted, ref } from 'vue';
import { generateWorkout, getOptions, saveWorkout } from '../api.js';
import ExercisePickerModal from '../components/ExercisePickerModal.vue';
import { add, draft, move, replace, setPlan } from '../draft.js';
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

const isTimed = (item) => item.duration_seconds !== undefined;
// Cardio blocks are long enough to edit in minutes. Stretches are edited in seconds.
const unit = (section) => (section.key === 'cardio' ? 60 : 1);

function setDuration(item, section, event) {
  const value = event.target.valueAsNumber;
  item.duration_seconds = Number.isNaN(value) ? '' : Math.round(value * unit(section));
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

        <ol class="cards">
          <li v-for="(item, index) in section.items" :key="item.key" class="exercise">
            <div class="arrows">
              <button type="button" :disabled="index === 0" :aria-label="`Move ${item.name} up`" @click="move(section, index, -1)">↑</button>
              <button type="button" :disabled="index === section.items.length - 1" :aria-label="`Move ${item.name} down`" @click="move(section, index, 1)">↓</button>
            </div>

            <div class="name">
              <span class="type">{{ options.movement_types[item.movement_type] ?? 'Exercise' }}</span>
              <button type="button" class="change" aria-haspopup="dialog" :aria-label="`Change ${item.name}`" @click="picking = { item, section }">
                <span>{{ item.name }}</span>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="7" cy="7" r="4.5" />
                  <path d="M10.5 10.5 14 14" />
                </svg>
              </button>
            </div>

            <div class="numbers">
              <label>
                <span>Sets</span>
                <input v-model.number="item.sets" type="number" min="1" step="1" required />
              </label>
              <label v-if="isTimed(item)">
                <span>{{ unit(section) === 60 ? 'Minutes' : 'Seconds' }}</span>
                <input
                  :value="item.duration_seconds === '' ? '' : item.duration_seconds / unit(section)"
                  type="number"
                  :min="1 / unit(section)"
                  step="any"
                  required
                  @input="setDuration(item, section, $event)"
                />
              </label>
              <label v-else>
                <span>Reps</span>
                <input v-model.number="item.reps" type="number" min="1" step="1" required />
              </label>
              <label>
                <span>Rest (s)</span>
                <input v-model.number="item.rest_seconds" type="number" min="0" step="1" required />
              </label>
            </div>

            <button type="button" class="remove" :aria-label="`Remove ${item.name}`" title="Remove" @click="section.items.splice(index, 1)">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </li>
        </ol>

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

.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }

/* Fixed column widths, so the same controls line up from card to card. */
.exercise {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 15rem 2rem;
  grid-template-areas: 'arrows name numbers remove';
  align-items: end;
  gap: 0.75rem;
  padding: 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius);
}
.exercise label { margin: 0; }
.exercise label > span, .type { display: block; margin-bottom: 0.25rem; color: var(--muted); font-size: 0.75rem; }
.type { text-transform: capitalize; }
.exercise input { height: 2.25rem; margin: 0; }
.exercise input { padding: 0 0.5rem; }

.arrows { grid-area: arrows; align-self: center; display: grid; gap: 0.25rem; }
.arrows button { width: 2rem; height: 1.6rem; padding: 0; line-height: 1; }
.arrows button:not(:disabled) { color: var(--accent); background: var(--accent-tint); border-color: var(--accent); }
.arrows button:hover:not(:disabled) { color: var(--on-primary); background: var(--primary); }
.name { grid-area: name; min-width: 0; }
.change { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; width: 100%; height: 2.25rem; font-weight: 400; text-align: left; background: var(--bg); }
.change span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.change svg { flex: none; color: var(--accent); }
.numbers { grid-area: numbers; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
.remove { grid-area: remove; align-self: center; display: grid; place-items: center; width: 2rem; height: 2.25rem; padding: 0; color: var(--muted); }
.remove:hover { color: var(--red); }

.add { width: 100%; margin-top: 0.5rem; color: var(--accent); background: none; border-color: var(--accent); border-style: dashed; }

/* Narrow screens put the numbers on their own row. */
@media (max-width: 640px) {
  .exercise {
    grid-template-columns: 2rem minmax(0, 1fr) 2rem;
    grid-template-areas:
      'arrows name remove'
      'arrows numbers remove';
  }
  /* Further apart, so a thumb doesn't hit the wrong arrow. */
  .arrows { gap: 1rem; }
}
</style>
