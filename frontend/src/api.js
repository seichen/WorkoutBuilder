async function request(path, options) {
  const res = await fetch(`/api/exercises${path}`, options);
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) {
    throw new Error(body?.error ?? 'The server was unable to complete your request. Please try again later.');
  }
  return body;
}

export const getOptions = () => request('/options');

export function listExercises(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const text = String(value); // arrays become "a,b"
    if (text) params.set(key, text);
  }
  return request(`?${params}`);
}

export const createExercise = (exercise) =>
  request('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(exercise),
  });

export const deleteExercise = (id) => request(`/${id}`, { method: 'DELETE' });
