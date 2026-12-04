// Builds a random workout from the exercises that match the user's choices.
import { randomInt as cryptoInt } from 'node:crypto';
import { BODY_TYPES, EQUIPMENT, Exercise, MOVEMENT_TYPES } from './models/Exercise.js';

const idOf = (list, label) => Number(Object.keys(list).find((id) => list[id] === label));

const FULL_BODY = idOf(BODY_TYPES, 'full');
const BODYWEIGHT = idOf(EQUIPMENT, 'bodyweight');
const types = (...labels) => labels.map((label) => idOf(MOVEMENT_TYPES, label));

// The movement types each goal can use. `defaults` applies when the user picks none.
// Strength work is counted in reps and cardio is timed, matching the rules in models/Workout.js.
export const GOALS = {
  strength: { allowed: types('push', 'pull', 'dynamic'), defaults: types('push', 'pull', 'dynamic') },
  cardio: { allowed: types('cardio', 'dynamic'), defaults: types('cardio') },
};

const STRETCH_SECONDS = 5 * 60;
const CARDIO_MINUTES = 30;
const CARDIO_BLOCK = { min: 5, max: 15 };

// Both ends included.
const between = (min, max) => cryptoInt(min, max + 1);

// throw things at the wall array randomizer, Fisher-Yates shuffle
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = between(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const query = (filter) => Exercise.find(filter).select('name movement_type').sort({ name: 1 }).lean();

const step = (exercise, values) => ({
  exercise: String(exercise._id),
  name: exercise.name,
  movement_type: exercise.movement_type,
  ...values,
});

// Splits `total` seconds as evenly as whole seconds allow.
const share = (total, parts, index) => Math.floor(total / parts) + (index < total % parts ? 1 : 0);

// 4 or 5 stretches adding up to 5 minutes. Ones in `avoid` are only used if there are too few others.
function stretchSteps(pool, avoid = []) {
  const used = new Set(avoid.map((item) => item.exercise));
  const fresh = shuffle(pool.filter((e) => !used.has(String(e._id))));
  const repeats = shuffle(pool.filter((e) => used.has(String(e._id))));
  const picked = [...fresh, ...repeats].slice(0, between(4, 5));
  return picked.map((exercise, i) =>
    step(exercise, { sets: 1, duration_seconds: share(STRETCH_SECONDS, picked.length, i), rest_seconds: 0 }),
  );
}

const compoundSteps = (pool) =>
  shuffle(pool)
    .slice(0, between(2, 3))
    .map((exercise) => {
      const scheme = between(0, 1) === 0 ? { sets: 4, reps: 6 } : { sets: 5, reps: 5 };
      return step(exercise, { ...scheme, rest_seconds: 120 });
    });

const accessorySteps = (pool) =>
  shuffle(pool)
    .slice(0, between(4, 5))
    .map((exercise) => step(exercise, { sets: 3, reps: between(10, 12), rest_seconds: 60 }));

// Random block lengths in whole minutes that add up to exactly 30.
function cardioBlocks() {
  const blocks = [];
  let left = CARDIO_MINUTES;
  while (left > 0) {
    const choices = [];
    for (let length = CARDIO_BLOCK.min; length <= Math.min(CARDIO_BLOCK.max, left); length++) {
      // Never leave a remainder too short to be a block of its own.
      if (left === length || left - length >= CARDIO_BLOCK.min) choices.push(length);
    }
    const length = choices[between(0, choices.length - 1)];
    blocks.push(length);
    left -= length;
  }
  return blocks;
}

function cardioSteps(pool) {
  if (!pool.length) return [];
  let queue = [];
  let previous;
  return cardioBlocks().map((minutes) => {
    // Use every exercise once before repeating any, and avoid the same one twice in a row.
    if (!queue.length) {
      queue = shuffle(pool);
      if (queue.length > 1 && queue[0] === previous) queue.push(queue.shift());
    }
    previous = queue.shift();
    return step(previous, { sets: 1, duration_seconds: minutes * 60, rest_seconds: 0 });
  });
}

function shortage(title, steps, wanted) {
  if (steps.length >= wanted) return null;
  if (!steps.length) return `${title}: no exercises match your choices.`;
  return `${title}: only ${steps.length} matching, wanted at least ${wanted}.`;
}

// Takes validated choices: a goal, and arrays of body type, equipment and movement type ids.
export async function generateWorkout({ goal, body_types, equipment_types, movement_types }) {
  // A full body workout can use anything.
  const bodies = body_types.includes(FULL_BODY) ? Object.keys(BODY_TYPES).map(Number) : body_types;
  // Warm-ups and cardio also take full body exercises, whichever part is being trained.
  const bodiesAndFull = [...new Set([...bodies, FULL_BODY])];
  const movements = movement_types.length ? movement_types : GOALS[goal].defaults;
  const main = { is_stretch: false, equipment: { $in: equipment_types }, movement_type: { $in: movements } };

  // Stretching never needs equipment, so bodyweight stretches are always allowed.
  const stretch = await query({
    is_stretch: true,
    body_type: { $in: bodiesAndFull },
    equipment: { $in: [...new Set([...equipment_types, BODYWEIGHT])] },
    movement_type: { $in: types('static', 'dynamic') },
  });

  const warmup = stretchSteps(stretch);
  const cooldown = stretchSteps(stretch, warmup);
  const pools = { stretch };
  let work;

  if (goal === 'strength') {
    const lifts = { ...main, body_type: { $in: bodies } };
    [pools.compound, pools.accessory] = await Promise.all([
      query({ ...lifts, is_compound: true }),
      query({ ...lifts, is_compound: false }),
    ]);
    work = [
      { key: 'compound', title: 'Compound lifts', pool: 'compound', items: compoundSteps(pools.compound), wanted: 2 },
      { key: 'accessory', title: 'Accessory work', pool: 'accessory', items: accessorySteps(pools.accessory), wanted: 4 },
    ];
  } else {
    pools.cardio = await query({ ...main, body_type: { $in: bodiesAndFull } });
    work = [{ key: 'cardio', title: 'Cardio', pool: 'cardio', items: cardioSteps(pools.cardio), wanted: 1 }];
  }

  const sections = [
    { key: 'warmup', title: 'Warm-up stretches', pool: 'stretch', items: warmup, wanted: 4 },
    ...work,
    { key: 'cooldown', title: 'Cool-down stretches', pool: 'stretch', items: cooldown, wanted: 4 },
  ];

  return {
    goal,
    warnings: sections.map((s) => shortage(s.title, s.items, s.wanted)).filter(Boolean),
    sections: sections.map(({ wanted, ...section }) => section),
    pools,
  };
}
