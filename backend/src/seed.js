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
  ['Push-Up', 1, [1, 5, 3], true, 1, 0],
  ['Dumbbell Shoulder Press', 1, [3, 5], true, 1, 2],
  ['Leg Press', 1, [8, 10], true, 2, 5],
  ['Goblet Squat', 1, [8, 10], true, 2, 3],
  ['Bodyweight Squat', 1, [8, 10], true, 2, 0],
  ['Romanian Deadlift', 2, [9, 10], true, 2, 1],
  ['Dumbbell Fly', 1, [1], false, 1, 2],
  ['Face Pull', 2, [3, 2], false, 1, 4],
  ['Dumbbell Lunge', 1, [8, 10], false, 2, 2],
  ['Glute Bridge', 1, [10, 9], false, 2, 0],
  ['Bodyweight Calf Raise', 1, [11], false, 2, 0],
];

// Same columns. These are saved as stretches.
const stretches = [
  ['Doorway Chest Stretch', 3, [1, 3], false, 1, 0],
  ['Cross-Body Shoulder Stretch', 3, [3], false, 1, 0],
  ['Overhead Triceps Stretch', 3, [5], false, 1, 0],
  ['Arm Circles', 5, [3], false, 1, 0],
  ['Wrist Flexor Stretch', 3, [6], false, 1, 0],
  ['Standing Quad Stretch', 3, [8], false, 2, 0],
  ['Seated Hamstring Stretch', 3, [9], false, 2, 0],
  ['Figure-Four Stretch', 3, [10], false, 2, 0],
  ['Wall Calf Stretch', 3, [11], false, 2, 0],
  ['Leg Swings', 5, [9, 10], false, 2, 0],
  ["World's Greatest Stretch", 5, [10, 9, 2], false, 3, 0],
  ['Cat-Cow', 5, [2, 7], false, 3, 0],
  ["Child's Pose", 3, [2, 3], false, 3, 0],
  ['Inchworm', 5, [9, 7], false, 3, 0],
];

// Same columns. Movement type 4 is cardio.
const cardio = [
  ['Jumping Jacks', 4, [11, 3], false, 3, 0],
  ['Running', 4, [8, 9, 11], false, 2, 0],
  ['High Knees', 4, [8, 7], false, 2, 0],
  ['Mountain Climbers', 4, [7, 3], false, 3, 0],
  ['Shadow Boxing', 4, [3, 7], false, 1, 0],
  ['Stationary Bike', 4, [8, 9], false, 2, 5],
  ['Rowing Machine', 4, [2, 8], false, 3, 5],
  ['Elliptical', 4, [8, 10], false, 3, 5],
  ['Kettlebell Swing Intervals', 4, [10, 9], true, 3, 3],
];

const rows = [
  ...starters.map((row) => [...row, false]),
  ...stretches.map((row) => [...row, true]),
  ...cardio.map((row) => [...row, false]),
];

await connect();
await Promise.all([Exercise.init(), User.init()]);

const result = await Exercise.bulkWrite(
  rows.map(([name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch]) => ({
    updateOne: {
      filter: { name },
      update: { $setOnInsert: { name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch } },
      upsert: true,
      collation: NAME_COLLATION,
    },
  })),
);

console.log(`Added ${result.upsertedCount} exercises.`);
await mongoose.disconnect();
