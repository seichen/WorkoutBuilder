import { createApp, watch } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { getMe } from './api.js';
import { isLoggedIn, session } from './auth.js';
import EditWorkoutView from './views/EditWorkoutView.vue';
import ExercisesView from './views/ExercisesView.vue';
import GeneratorView from './views/GeneratorView.vue';
import HistoryView from './views/HistoryView.vue';
import PlayerView from './views/PlayerView.vue';
import WorkoutsView from './views/WorkoutsView.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: GeneratorView, meta: { requiresAuth: true } },
    { path: '/exercises', component: ExercisesView },
    { path: '/history', component: HistoryView, meta: { requiresAuth: true } },
    { path: '/workouts', component: WorkoutsView },
    { path: '/workouts/:id/edit', component: EditWorkoutView, meta: { requiresAuth: true } },
    { path: '/workouts/:id/play', component: PlayerView, meta: { requiresAuth: true } },
  ],
});

// The generator, history, editor and player are for logged-in users only. Everyone else gets the workouts.
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !isLoggedIn.value) return '/workouts';
});

// The guard only runs on navigation, so logging out while on one of those is handled here.
watch(isLoggedIn, (loggedIn) => {
  if (!loggedIn && router.currentRoute.value.meta.requiresAuth) router.replace('/workouts');
});

// A saved token may have expired. A 401 here logs out; any other failure leaves the session alone.
if (isLoggedIn.value) {
  getMe()
    .then((user) => (session.user = user))
    .catch(() => {});
}

createApp(App).use(router).mount('#app');
