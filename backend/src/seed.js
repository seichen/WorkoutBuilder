// Adds some starter exercises. Safe to re-run: existing names are left as they are.
import mongoose from 'mongoose';
import { connect } from './db.js';
import { Exercise, NAME_COLLATION } from './models/Exercise.js';
import { User } from './models/User.js';

// Numbers refer to the lists in models/Exercise.js.
// [name, movement_type, muscle_groups, is_compound, body_type, equipment]
const starters = [
  ['Bench Press', 1, [1, 5, 3], true, 1, 1],
  ['Overhead Press', 1, [3, 5], true, 1, 1],
  ['Tricep Pushdown', 1, [5], false, 1, 5],
  ['Lateral Raise', 1, [3], false, 1, 2],
  ['Back Squat', 1, [8, 10, 7], true, 2, 1],
  ['Leg Extension', 1, [8], false, 2, 5],
  ['Standing Calf Raise', 1, [11], false, 2, 5],
  ['Deadlift', 2, [2, 9, 10], true, 3, 1],
  ['Pull-Up', 2, [2, 4], true, 1, 0],
  ['Barbell Row', 2, [2, 4], true, 1, 1],
  ['Bicep Curl', 2, [4, 6], false, 1, 2],
  ['Hamstring Curl', 2, [9], false, 2, 5],
  ['Plank', 3, [7], false, 3, 0],
];

await connect();
await Promise.all([Exercise.init(), User.init()]);

const result = await Exercise.bulkWrite(
  starters.map(([name, movement_type, muscle_groups, is_compound, body_type, equipment]) => ({
    updateOne: {
      filter: { name },
      update: { $setOnInsert: { name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch: false } },
      upsert: true,
      collation: NAME_COLLATION,
    },
  })),
);

console.log(`Added ${result.upsertedCount} exercises.`);
await mongoose.disconnect();
