// Adds some starter exercises. Safe to re-run: existing names are left as they are.
import mongoose from 'mongoose';
import { connect } from './db.js';
import { Exercise, NAME_COLLATION } from './models/Exercise.js';

const starters = [
  ['Bench Press', 'push', ['chest', 'triceps', 'shoulders'], true],
  ['Overhead Press', 'push', ['shoulders', 'triceps'], true],
  ['Tricep Pushdown', 'push', ['triceps'], false],
  ['Lateral Raise', 'push', ['shoulders'], false],
  ['Back Squat', 'push', ['quads', 'glutes', 'core'], true],
  ['Leg Extension', 'push', ['quads'], false],
  ['Standing Calf Raise', 'push', ['calves'], false],
  ['Deadlift', 'pull', ['back', 'hamstrings', 'glutes'], true],
  ['Pull-Up', 'pull', ['back', 'biceps'], true],
  ['Barbell Row', 'pull', ['back', 'biceps'], true],
  ['Bicep Curl', 'pull', ['biceps', 'forearms'], false],
  ['Hamstring Curl', 'pull', ['hamstrings'], false],
  ['Plank', 'static', ['core'], false],
];

await connect();
await Exercise.init();

const result = await Exercise.bulkWrite(
  starters.map(([name, movement_type, muscle_groups, is_compound]) => ({
    updateOne: {
      filter: { name },
      update: { $setOnInsert: { name, movement_type, muscle_groups, is_compound } },
      upsert: true,
      collation: NAME_COLLATION,
    },
  })),
);

console.log(`Added ${result.upsertedCount} exercises.`);
await mongoose.disconnect();
