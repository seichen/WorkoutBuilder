<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getWorkout, startSession, updateSession } from '../api.js';
import { toast } from '../toast.js';

const route = useRoute();
const router = useRouter();
const name = ref('');
const error = ref('');
// Every set and every rest, in the order they are done.
const phases = ref(null);
const index = ref(0);

// The record of this play-through on the server.
let session = null;
// Saves run one at a time, so an older one can't land last. While one is in flight, newer
// changes wait together, so a slow connection doesn't build up a queue.
let unsent = null;
let saving = null;
let failing = false; // so that being offline doesn't raise a message every second

// Time is worked out from the clock, so a slowed-down background tab stays accurate.
const now = ref(Date.now());
const startedAt = ref(null); // null while paused
const banked = ref(0); // milliseconds spent on this phase before the last pause

function toPhases(steps) {
  const list = [];
  steps.forEach((step, position) => {
    if (!step.exercise) return; // a deleted exercise leaves a step with nothing to do
    for (let set = 1; set <= step.sets; set++) {
      list.push({ position, title: step.exercise.name, set, sets: step.sets, reps: step.reps, seconds: step.duration_seconds });
      if (step.rest_seconds) list.push({ rest: true, title: 'Rest', seconds: step.rest_seconds });
    }
  });
  if (list.at(-1)?.rest) list.pop(); // nothing left to rest for
  // A rest counts as part of the set it leads into, so leaving during the last one doesn't repeat the exercise.
  list.forEach((phase, i) => {
    if (phase.rest) Object.assign(phase, { position: list[i + 1].position, set: list[i + 1].set });
  });
  return list;
}

const current = computed(() => phases.value?.[index.value]);
const finished = computed(() => phases.value?.length > 0 && index.value === phases.value.length);
const paused = computed(() => startedAt.value === null);
const elapsed = computed(() => banked.value + (paused.value ? 0 : Math.max(0, now.value - startedAt.value)));

function clock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Timed sets and rests count down. A set of reps counts up until Done is pressed.
const timer = computed(() => {
  const { seconds } = current.value;
  return clock(seconds ? Math.max(0, Math.ceil(seconds - elapsed.value / 1000)) : Math.floor(elapsed.value / 1000));
});

function label(phase) {
  if (phase.rest) return `Rest ${clock(phase.seconds)}`;
  const amount = phase.reps != null ? `${phase.reps} reps` : clock(phase.seconds);
  return `${phase.title}, set ${phase.set} of ${phase.sets} (${amount})`;
}

// What's next, and after a rest, what the rest leads into.
const upcoming = computed(() => {
  const [next, after] = phases.value.slice(index.value + 1);
  if (!next) return { next: 'Finish' };
  return { next: label(next), then: next.rest && after ? label(after) : null };
});

// Moves to another phase. A paused workout stays paused.
function go(to) {
  index.value = to;
  banked.value = 0;
  now.value = Date.now();
  if (!paused.value) startedAt.value = now.value;
}

function toggle() {
  now.value = Date.now();
  if (paused.value) {
    startedAt.value = now.value;
  } else {
    banked.value = elapsed.value;
    startedAt.value = null;
  }
}

function tick() {
  now.value = Date.now();
  const seconds = current.value?.seconds;
  if (seconds && !paused.value && elapsed.value >= seconds * 1000) go(index.value + 1);
}

async function send(id) {
  while (unsent) {
    const changes = unsent;
    unsent = null;
    try {
      await updateSession(id, changes);
      failing = false;
    } catch (e) {
      if (!failing) toast.error(`Progress not saved: ${e.message}`); // the timer carries on
      failing = true;
    }
  }
  saving = null;
}

function save(changes) {
  unsent = { ...unsent, ...changes };
  saving ??= send(session._id);
}

// The exact spot: the exercise, the set (or the rest before it) and the time spent on that.
function saveSpot() {
  if (!session || !current.value) return;
  const { position, set, rest = false } = current.value;
  save({ position, set_number: set, resting: rest, elapsed_ms: Math.round(elapsed.value) });
}

// Saved every second of play, and at once on pausing or moving to another set or rest.
watch(() => current.value && `${index.value} ${Math.floor(elapsed.value / 1000)} ${paused.value}`, saveSpot);
watch(finished, (done) => {
  if (!done) return;
  save({ finished: true });
  keepInUrl(); // there is nothing left to resume
});

// The session being played is named in the address, so reloading resumes it instead of starting another.
function keepInUrl(id) {
  router.replace({ query: id ? { session: id } : {} });
}

// Where a session was left, as an index into the list and the time already spent there.
function resumeAt(list, { position, set_number, resting, elapsed_ms }) {
  const at = list.findIndex((item) => item.position === position && item.set === set_number && Boolean(item.rest) === resting);
  if (at >= 0) return { at, spent: elapsed_ms };
  // Nothing saved, or the workout has since been edited: the first set of the exercise it was left on.
  return { at: Math.max(0, list.findIndex((item) => !item.rest && item.position >= position)), spent: 0 };
}

// A finished session stays as it is, so playing again starts a new one.
async function playAgain() {
  try {
    await saving;
    session = await startSession(route.params.id);
    if (left) return;
    keepInUrl(session._id);
    go(0);
  } catch (e) {
    toast.error(e.message);
  }
}

let interval;
let left = false;

onMounted(async () => {
  try {
    const workout = await getWorkout(route.params.id);
    if (left) return; // navigated away while loading
    name.value = workout.name;
    const list = toPhases(workout.exercises);
    if (list.length) {
      session = await startSession(workout._id, route.query.session);
      if (left) return;
      keepInUrl(session._id);
      const { at, spent } = resumeAt(list, session);
      index.value = at;
      banked.value = spent;
    }
    phases.value = list;
    startedAt.value = now.value = Date.now();
    interval = setInterval(tick, 200);
  } catch (e) {
    error.value = e.message;
  }
});

onUnmounted(() => {
  saveSpot(); // the part of a second since the last save
  left = true;
  clearInterval(interval);
});
</script>

<template>
  <div class="player">
    <div class="top">
      <h2>{{ name }}</h2>
      <RouterLink to="/workouts" :class="{ exit: !finished }">{{ finished ? 'Back to workouts' : 'Exit' }}</RouterLink>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!phases" class="muted">Loading…</p>
    <p v-else-if="!phases.length" class="muted">This workout has no exercises left to play.</p>

    <section v-else-if="finished" class="card now">
      <p class="title" role="status">Workout complete</p>
      <button type="button" @click="playAgain">Play again</button>
    </section>

    <template v-else>
      <progress :value="index" :max="phases.length" aria-label="Workout progress"></progress>

      <section class="card now" :class="{ resting: current.rest }">
        <div aria-live="polite">
          <p class="muted">{{ paused ? 'Paused' : 'Now' }}</p>
          <p class="title">{{ current.title }}</p>
          <p v-if="!current.rest" class="detail">
            Set {{ current.set }} of {{ current.sets }}<template v-if="current.reps != null"> · {{ current.reps }} reps</template>
          </p>
        </div>

        <p class="timer" role="timer">{{ timer }}</p>

        <div class="controls">
          <button type="button" :disabled="index === 0" @click="go(index - 1)">Back</button>
          <button type="button" @click="toggle">{{ paused ? 'Resume' : 'Pause' }}</button>
          <button type="button" :class="{ done: !current.seconds }" @click="go(index + 1)">{{ current.seconds ? 'Skip' : 'Done' }}</button>
        </div>
      </section>

      <section class="next">
        <p class="muted">Up next</p>
        <p>{{ upcoming.next }}</p>
        <p v-if="upcoming.then" class="muted">Then {{ upcoming.then }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.player { max-width: 560px; margin: 0 auto; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
.top a { color: var(--accent); white-space: nowrap; }
/* A link that looks like a red button. */
.top .exit { padding: 0.3rem 0.9rem; font-weight: 500; color: var(--red); text-decoration: none; border: 1px solid var(--red); border-radius: var(--radius); }
.top .exit:hover { background: var(--bg-hover); }

progress { display: block; width: 100%; height: 6px; margin-bottom: 1rem; accent-color: var(--accent); }

.now { text-align: center; padding: 1.5rem 1rem; }
.now p { margin: 0; }
.resting { border-color: var(--accent); background: var(--accent-tint); }
.title { font-size: 1.75rem; font-weight: 600; line-height: 1.25; }
.detail { font-size: 1.1rem; }
/* Equal-width digits, so the time doesn't shift as it changes. */
.now .timer { margin: 0.5rem 0 1rem; font-size: clamp(4rem, 22vw, 7rem); font-variant-numeric: tabular-nums; line-height: 1.1; }

.controls { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
.controls button { padding: 0.7rem; font-size: 1rem; }
.controls .done { color: var(--on-primary); background: var(--primary); }
.controls .done:hover { background: var(--primary-hover); }

.next { margin-top: 1rem; padding: 0.75rem 1rem; background: var(--bg-subtle); border: 1px solid var(--border); border-radius: var(--radius); }
.next p { margin: 0; }
</style>
