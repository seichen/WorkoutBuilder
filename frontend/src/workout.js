// The workout being built. Kept in localStorage so it survives a page reload.
import { reactive, watch } from 'vue';

const KEY = 'workout-builder:current';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export const workout = reactive(load());

watch(workout, (items) => localStorage.setItem(KEY, JSON.stringify(items)));

export const isInWorkout = (id) => workout.some((item) => item._id === id);

export function addToWorkout(exercise) {
  if (!isInWorkout(exercise._id)) {
    workout.push({ _id: exercise._id, name: exercise.name, sets: 3, reps: 10 });
  }
}

export function removeFromWorkout(id) {
  const index = workout.findIndex((item) => item._id === id);
  if (index !== -1) workout.splice(index, 1);
}

export function move(index, step) {
  const target = index + step;
  if (target < 0 || target >= workout.length) return;
  const [item] = workout.splice(index, 1);
  workout.splice(target, 0, item);
}
