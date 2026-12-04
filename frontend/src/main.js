import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { getMe } from './api.js';
import { isLoggedIn, session } from './auth.js';
import BuilderView from './views/BuilderView.vue';
import ExercisesView from './views/ExercisesView.vue';
import LoginView from './views/LoginView.vue';
import RegisterView from './views/RegisterView.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: BuilderView },
    { path: '/exercises', component: ExercisesView },
    { path: '/login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', component: RegisterView, meta: { guestOnly: true } },
  ],
});

router.beforeEach((to) => (to.meta.guestOnly && isLoggedIn.value ? '/' : true));

// A saved token may have expired. A 401 here logs out; any other failure leaves the session alone.
if (isLoggedIn.value) {
  getMe()
    .then((user) => (session.user = user))
    .catch(() => {});
}

createApp(App).use(router).mount('#app');
