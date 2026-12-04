import { logout, session } from './auth.js';

async function request(path, { method = 'GET', data } = {}) {
  const { token } = session;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (data) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, { method, headers, body: data && JSON.stringify(data) });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  // The token we sent was rejected. A failed login sends none, so it doesn't count.
  if (res.status === 401 && token && token === session.token) logout();
  if (!res.ok || body === null) {
    throw new Error(body?.error ?? 'The server was unable to complete your request. Please try again later.');
  }
  return body;
}

export const register = (details) => request('/auth/register', { method: 'POST', data: details });
export const login = (credentials) => request('/auth/login', { method: 'POST', data: credentials });
export const getMe = () => request('/auth/me');
export const updateMe = (changes) => request('/auth/me', { method: 'PATCH', data: changes });

export const getOptions = () => request('/exercises/options');

// The lists come a page at a time (PAGE_SIZE in backend/src/paging.js). This collects them all,
// so the grids can filter and sort everything.
export const PAGE_SIZE = 100;

async function requestAll(path, params = new URLSearchParams()) {
  const all = [];
  for (let page = 1; ; page++) {
    params.set('page', page);
    const batch = await request(`${path}?${params}`);
    all.push(...batch);
    if (batch.length < PAGE_SIZE) return all;
  }
}

export function listExercises(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const text = String(value); // arrays become "a,b"
    if (text) params.set(key, text);
  }
  return requestAll('/exercises', params);
}

export const createExercise = (exercise) => request('/exercises', { method: 'POST', data: exercise });

export const deleteExercise = (id) => request(`/exercises/${id}`, { method: 'DELETE' });

export const listWorkouts = () => requestAll('/workouts');
export const getWorkout = (id) => request(`/workouts/${encodeURIComponent(id)}`);
export const generateWorkout = (choices) => request('/workouts/generate', { method: 'POST', data: choices });
export const saveWorkout = (workout) => request('/workouts', { method: 'POST', data: workout });
export const updateWorkout = (id, workout) => request(`/workouts/${encodeURIComponent(id)}`, { method: 'PUT', data: workout });
export const deleteWorkout = (id) => request(`/workouts/${id}`, { method: 'DELETE' });

// A session of playing a workout. There may be several unfinished ones of the same workout.
// The history can grow without limit, so it is read a page at a time.
export const listSessions = (page) => request(`/user-workouts?page=${page}`);
// Resumes the session whose id is given, or starts a new one without it.
export const startSession = (workout, session) =>
  request('/user-workouts', { method: 'POST', data: { workout, mode: session ? 'resume' : 'new', session } });
export const updateSession = (id, changes) => request(`/user-workouts/${id}`, { method: 'PATCH', data: changes });
