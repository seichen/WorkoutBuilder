// Short status messages that float over the page and go away by themselves.
import { reactive } from 'vue';

export const toasts = reactive([]);

// Errors stay longer, as there is more to read.
const LIFETIME = { success: 4000, error: 7000 };
const timers = new Map();
let nextId = 0;

export function dismiss(id) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  const index = toasts.findIndex((t) => t.id === id);
  if (index !== -1) toasts.splice(index, 1);
}

// A message already on screen is replaced, so repeated failures don't pile up.
function show(type, text) {
  const same = toasts.find((t) => t.type === type && t.text === text);
  if (same) dismiss(same.id);
  const id = ++nextId;
  const duration = LIFETIME[type];
  toasts.push({ id, type, text, duration });
  timers.set(id, setTimeout(dismiss, duration, id));
}

export const toast = {
  success: (text) => show('success', text),
  error: (text) => show('error', text),
};
