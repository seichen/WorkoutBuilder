// The generator's choices and the unsaved workout. Kept in localStorage so they survive a reload.
import { reactive, watch } from 'vue';

const KEY = 'workout-builder:draft';

const blankChoices = () => ({ goal: 'strength', body_types: [], equipment_types: [], movement_types: [] });

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.choices) return { choices: saved.choices, plan: saved.plan ?? null };
  } catch {
    // Unreadable, so start fresh.
  }
  return { choices: blankChoices(), plan: null };
}

export const draft = reactive(load());

watch(draft, (value) => localStorage.setItem(KEY, JSON.stringify(value)), { deep: true });

// Each card needs its own key, because an exercise can appear more than once.
export const newKey = () => crypto.randomUUID();

// Takes what the generate request returns.
export function setPlan(plan, name) {
  for (const section of plan.sections) {
    section.items = section.items.map((item) => ({ ...item, key: newKey() }));
  }
  draft.plan = { ...plan, name };
}

export function move(section, index, step) {
  const target = index + step;
  if (target < 0 || target >= section.items.length) return;
  const [item] = section.items.splice(index, 1);
  section.items.splice(target, 0, item);
}

// Swaps the exercise on a card, keeping its sets, reps or time.
export function replace(item, exercise) {
  Object.assign(item, { exercise: exercise._id, name: exercise.name, movement_type: exercise.movement_type });
}

export const DEFAULTS = {
  warmup: { sets: 1, duration_seconds: 60, rest_seconds: 0 },
  compound: { sets: 4, reps: 6, rest_seconds: 120 },
  accessory: { sets: 3, reps: 10, rest_seconds: 60 },
  cardio: { sets: 1, duration_seconds: 300, rest_seconds: 0 },
  cooldown: { sets: 1, duration_seconds: 60, rest_seconds: 0 },
};

// Adds a random exercise from the section's pool, preferring one it doesn't have yet.
export function add(section) {
  const pool = draft.plan.pools[section.pool];
  const used = new Set(section.items.map((item) => item.exercise));
  const unused = pool.filter((exercise) => !used.has(exercise._id));
  const from = unused.length ? unused : pool;
  const exercise = from[Math.floor(Math.random() * from.length)];
  const item = { key: newKey(), ...DEFAULTS[section.key] };
  replace(item, exercise);
  section.items.push(item);
}

// For when an exercise is deleted from the database.
export function removeExercise(id) {
  if (!draft.plan) return;
  for (const section of draft.plan.sections) {
    section.items = section.items.filter((item) => item.exercise !== id);
  }
  for (const [name, pool] of Object.entries(draft.plan.pools)) {
    draft.plan.pools[name] = pool.filter((exercise) => exercise._id !== id);
  }
}
