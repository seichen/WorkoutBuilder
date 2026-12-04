import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { getMe } from './api.js';
import { isLoggedIn, session } from './auth.js';
import ExercisesView from './views/ExercisesView.vue';
import GeneratorView from './views/GeneratorView.vue';
import WorkoutsView from './views/WorkoutsView.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: GeneratorView },
    { path: '/exercises', component: ExercisesView },
    { path: '/workouts', component: WorkoutsView },
  ],
});

// A saved token may have expired. A 401 here logs out; any other failure leaves the session alone.
if (isLoggedIn.value) {
  getMe()
    .then((user) => (session.user = user))
    .catch(() => {});
}

createApp(App).use(router).mount('#app');
