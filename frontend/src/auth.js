// The logged-in user and their token. Kept in localStorage so a reload stays logged in.
import { computed, reactive, watch } from 'vue';

const KEY = 'workout-builder:session';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.token && saved?.user) return { token: saved.token, user: saved.user };
  } catch {
    // Unreadable, so start logged out.
  }
  return { token: null, user: null };
}

export const session = reactive(load());

export const isLoggedIn = computed(() => Boolean(session.token));

watch(session, ({ token, user }) => {
  if (token) localStorage.setItem(KEY, JSON.stringify({ token, user }));
  else localStorage.removeItem(KEY);
});

// What the delete buttons go by. The server enforces the same rule.
export const canChange = (item) => Boolean(session.user && (session.user.is_admin || item.user === session.user._id));

// Takes the { token, user } that login and register return.
export function startSession({ token, user }) {
  Object.assign(session, { token, user });
}

export function logout() {
  Object.assign(session, { token: null, user: null });
}
