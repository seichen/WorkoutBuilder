import { ref, watchEffect } from 'vue';

// A saved choice wins; until there is one, follow the system setting.
const saved = localStorage.getItem('theme');
export const theme = ref(saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

watchEffect(() => (document.documentElement.dataset.theme = theme.value));

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', theme.value);
}
