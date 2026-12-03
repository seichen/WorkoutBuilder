import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import BuilderView from './views/BuilderView.vue';
import ExercisesView from './views/ExercisesView.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: BuilderView },
    { path: '/exercises', component: ExercisesView },
  ],
});

createApp(App).use(router).mount('#app');
