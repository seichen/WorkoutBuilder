<script setup>
import { computed, onMounted, ref } from 'vue';
import { listSessions, PAGE_SIZE } from '../api.js';
import { toast } from '../toast.js';

const sessions = ref([]);
const loading = ref(false);
const more = ref(false);
const error = ref('');
const page = ref(0); // the last one loaded

async function load() {
  loading.value = true;
  try {
    const batch = await listSessions(page.value + 1);
    // A session started since the last page pushes one onto this page a second time.
    const seen = new Set(sessions.value.map((s) => s._id));
    sessions.value.push(...batch.filter((s) => !seen.has(s._id)));
    page.value++;
    more.value = batch.length === PAGE_SIZE;
  } catch (e) {
    if (page.value) toast.error(e.message);
    else error.value = e.message;
  } finally {
    loading.value = false;
  }
}

// Playing a workout picks up its newest unfinished session, so only that one can be resumed.
const resumable = computed(() => {
  const newest = new Map();
  for (const s of sessions.value) {
    if (s.workout && !s.end_time && !newest.has(s.workout._id)) newest.set(s.workout._id, s._id);
  }
  return new Set(newest.values());
});

const when = (date) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function status(s) {
  if (s.end_time) return `Finished ${when(s.end_time)}`;
  const total = s.workout?.exercises.length;
  // The workout may have been edited to have fewer exercises since.
  if (!total) return 'Unfinished';
  const set = s.set_number ? `, set ${s.set_number}` : '';
  return `Unfinished, on exercise ${Math.min(s.position + 1, total)} of ${total}${set}`;
}

onMounted(load);
</script>

<template>
  <div class="history">
    <h2>History</h2>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!page" class="muted">Loading…</p>
    <p v-else-if="!sessions.length" class="muted">
      Nothing here yet. <RouterLink to="/workouts">Pick a workout</RouterLink> to play.
    </p>

    <ul v-else>
      <li v-for="s in sessions" :key="s._id" class="card">
        <div>
          <p class="name">{{ s.workout?.name ?? '(deleted workout)' }}</p>
          <p class="muted">Started {{ when(s.start_time) }}</p>
          <p>{{ status(s) }}</p>
        </div>
        <RouterLink
          v-if="resumable.has(s._id)"
          class="resume"
          :to="`/workouts/${s.workout._id}/play`"
          :aria-label="`Resume ${s.workout.name}`"
        >Resume</RouterLink>
      </li>
    </ul>

    <button v-if="more" type="button" :disabled="loading" @click="load">{{ loading ? 'Loading…' : 'Load more' }}</button>
  </div>
</template>

<style scoped>
.history { max-width: 640px; margin: 0 auto; }
ul { padding: 0; list-style: none; }
li { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.75rem; }
li p { margin: 0; }
.name { font-weight: 600; overflow-wrap: anywhere; }
.resume { padding: 0.5rem 1rem; font-weight: 500; color: var(--on-primary); text-decoration: none; background: var(--primary); border-radius: var(--radius); }
.resume:hover { background: var(--primary-hover); }
a:not(.resume) { color: var(--accent); }
</style>
