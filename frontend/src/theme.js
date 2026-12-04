import { ref, watch, watchEffect } from 'vue';
import { updateMe } from './api.js';
import { session } from './auth.js';
import { toast } from './toast.js';

// The account stores a number: THEMES in backend/src/models/User.js.
const THEMES = { 1: 'light', 2: 'dark' };

// The account's choice wins. This browser's copy covers logged-out visits, and until there is
// any choice we follow the system setting.
const saved = localStorage.getItem('theme');
export const theme = ref(saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

watchEffect(() => (document.documentElement.dataset.theme = theme.value));

// Covers logging in, and the fresh copy of the user that is fetched on load.
watch(
  () => THEMES[session.user?.theme],
  (choice) => {
    if (!choice) return;
    theme.value = choice;
    localStorage.setItem('theme', choice);
  },
  { immediate: true },
);

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', theme.value);
  if (!session.user) return;
  const choice = theme.value === 'dark' ? 2 : 1;
  session.user.theme = choice;
  updateMe({ theme: choice }).catch((err) => toast.error(err.message));
}
