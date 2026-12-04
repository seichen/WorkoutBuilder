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

export const getOptions = () => request('/exercises/options');

export function listExercises(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const text = String(value); // arrays become "a,b"
    if (text) params.set(key, text);
  }
  return request(`/exercises?${params}`);
}

export const createExercise = (exercise) => request('/exercises', { method: 'POST', data: exercise });

export const deleteExercise = (id) => request(`/exercises/${id}`, { method: 'DELETE' });

export const listWorkouts = () => request('/workouts');
export const getWorkout = (id) => request(`/workouts/${encodeURIComponent(id)}`);
export const generateWorkout = (choices) => request('/workouts/generate', { method: 'POST', data: choices });
export const saveWorkout = (workout) => request('/workouts', { method: 'POST', data: workout });
export const deleteWorkout = (id) => request(`/workouts/${id}`, { method: 'DELETE' });

// A session of playing a workout. Starting returns the unfinished one, if there is one.
export const startSession = (workout) => request('/user-workouts', { method: 'POST', data: { workout } });
export const updateSession = (id, changes) => request(`/user-workouts/${id}`, { method: 'PATCH', data: changes });
