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

  // Chest, shoulders and triceps
  ['Incline Bench Press', 1, [1, 3, 5], true, 1, 1],
  ['Close-Grip Bench Press', 1, [5, 1], true, 1, 1],
  ['Dumbbell Bench Press', 1, [1, 5, 3], true, 1, 2],
  ['Incline Dumbbell Press', 1, [1, 3, 5], true, 1, 2],
  ['Machine Chest Press', 1, [1, 5], true, 1, 5],
  ['Pec Deck', 1, [1], false, 1, 5],
  ['Band Chest Press', 1, [1, 5], true, 1, 4],
  ['Incline Push-Up', 1, [1, 5], true, 1, 0],
  ['Diamond Push-Up', 1, [5, 1], true, 1, 0],
  ['Pike Push-Up', 1, [3, 5], true, 1, 0],
  ['Bench Dip', 1, [5, 3], false, 1, 0],
  ['Chest Dip', 1, [1, 5, 3], true, 1, 0],
  ['Arnold Press', 1, [3, 5], true, 1, 2],
  ['Kettlebell Overhead Press', 1, [3, 5], true, 1, 3],
  ['Dumbbell Front Raise', 1, [3], false, 1, 2],
  ['Band Lateral Raise', 1, [3], false, 1, 4],
  ['Skull Crusher', 1, [5], false, 1, 1],
  ['Overhead Dumbbell Triceps Extension', 1, [5], false, 1, 2],
  ['Band Triceps Pushdown', 1, [5], false, 1, 4],

  // Back, biceps and forearms
  ['Chin-Up', 2, [4, 2], true, 1, 0],
  ['Inverted Row', 2, [2, 4], true, 1, 0],
  ['Lat Pulldown', 2, [2, 4], true, 1, 5],
  ['Seated Cable Row', 2, [2, 4], true, 1, 5],
  ['T-Bar Row', 2, [2, 4], true, 1, 1],
  ['One-Arm Dumbbell Row', 2, [2, 4], true, 1, 2],
  ['Kettlebell Row', 2, [2, 4], true, 1, 3],
  ['Band Seated Row', 2, [2, 4], true, 1, 4],
  ['Band Pull-Apart', 2, [3, 2], false, 1, 4],
  ['Dumbbell Reverse Fly', 2, [3, 2], false, 1, 2],
  ['Barbell Shrug', 2, [2], false, 1, 1],
  ['Barbell Curl', 2, [4, 6], false, 1, 1],
  ['Hammer Curl', 2, [4, 6], false, 1, 2],
  ['Preacher Curl', 2, [4], false, 1, 5],
  ['Band Bicep Curl', 2, [4], false, 1, 4],
  ['Dumbbell Wrist Curl', 2, [6], false, 1, 2],
  ['Reverse Barbell Curl', 2, [6, 4], false, 1, 1],

  // Legs and glutes
  ['Front Squat', 1, [8, 10, 7], true, 2, 1],
  ['Hack Squat', 1, [8, 10], true, 2, 5],
  ['Bulgarian Split Squat', 1, [8, 10], true, 2, 2],
  ['Dumbbell Step-Up', 1, [8, 10], true, 2, 2],
  ['Reverse Lunge', 1, [8, 10], true, 2, 0],
  ['Lateral Lunge', 1, [8, 10], true, 2, 0],
  ['Wall Sit', 3, [8, 10], false, 2, 0],
  ['Sumo Deadlift', 2, [10, 9, 2], true, 2, 1],
  ['Barbell Hip Thrust', 1, [10, 9], false, 2, 1],
  ['Barbell Good Morning', 2, [9, 10, 2], true, 2, 1],
  ['Single-Leg Romanian Deadlift', 2, [9, 10], true, 2, 2],
  ['Nordic Hamstring Curl', 2, [9], false, 2, 0],
  ['Cable Glute Kickback', 1, [10], false, 2, 5],
  ['Hip Abduction Machine', 1, [10], false, 2, 5],
  ['Band Lateral Walk', 5, [10], false, 2, 4],
  ['Seated Calf Raise', 1, [11], false, 2, 5],
  ['Dumbbell Calf Raise', 1, [11], false, 2, 2],

  // Core and full body
  ['Side Plank', 3, [7], false, 3, 0],
  ['Hollow Hold', 3, [7], false, 3, 0],
  ['Crunch', 2, [7], false, 3, 0],
  ['Bicycle Crunch', 5, [7], false, 3, 0],
  ['Hanging Leg Raise', 2, [7, 6], false, 3, 0],
  ['Dead Bug', 5, [7], false, 3, 0],
  ['Russian Twist', 5, [7], false, 3, 2],
  ['Cable Crunch', 2, [7], false, 3, 5],
  ['Barbell Thruster', 1, [8, 10, 3, 5], true, 3, 1],
  ['Power Clean', 2, [9, 10, 2, 3], true, 3, 1],
  ['Kettlebell Clean and Press', 1, [3, 10, 7], true, 3, 3],
  ['Turkish Get-Up', 5, [7, 3, 10], true, 3, 3],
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
  ['Behind-the-Back Chest Stretch', 3, [1, 3], false, 1, 0],
  ['Wall Biceps Stretch', 3, [4, 1], false, 1, 0],
  ['Wrist Extensor Stretch', 3, [6], false, 1, 0],
  ['Thread the Needle', 3, [3, 2], false, 1, 0],
  ['Wall Angels', 5, [3, 2], false, 1, 0],
  ['Band Shoulder Dislocates', 5, [3, 1], false, 1, 4],
  ['Kneeling Hip Flexor Stretch', 3, [8, 10], false, 2, 0],
  ['Pigeon Pose', 3, [10], false, 2, 0],
  ['Butterfly Stretch', 3, [10, 9], false, 2, 0],
  ['Standing Forward Fold', 3, [9, 11], false, 2, 0],
  ['Couch Stretch', 3, [8], false, 2, 0],
  ['Walking Knee Hugs', 5, [10], false, 2, 0],
  ['Walking Quad Pulls', 5, [8], false, 2, 0],
  ['Ankle Circles', 5, [11], false, 2, 0],
  ['Hip Circles', 5, [10, 7], false, 2, 0],
  ['Downward Dog', 3, [9, 11, 3], false, 3, 0],
  ['Cobra Stretch', 3, [7, 1], false, 3, 0],
  ['Supine Spinal Twist', 3, [2, 10], false, 3, 0],
  ['Standing Side Bend', 5, [7, 2], false, 3, 0],
  ['Torso Twists', 5, [7, 2], false, 3, 0],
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
  ['Burpees', 4, [8, 1, 7], true, 3, 0],
  ['Skater Hops', 4, [10, 8], false, 2, 0],
  ['Butt Kicks', 4, [9, 11], false, 2, 0],
  ['Squat Jumps', 4, [8, 10, 11], true, 2, 0],
  ['Brisk Walking', 4, [11, 10], false, 2, 0],
  ['Stair Climber', 4, [10, 8, 11], false, 2, 5],
  ['Incline Treadmill Walk', 4, [10, 11, 9], false, 2, 5],
  ['Jump Rope', 4, [11, 6], false, 3, 0],
  ['Swimming', 4, [2, 3, 7], false, 3, 0],
  ['Bear Crawl', 4, [3, 7, 8], true, 3, 0],
  ['Plank Jacks', 4, [7, 3], false, 3, 0],
  ['Assault Bike', 4, [8, 3], false, 3, 5],
  ['Dumbbell Thruster Intervals', 4, [8, 3], true, 3, 2],
  ['Band Punches', 4, [3, 7], false, 1, 4],
  ['Arm Ergometer', 4, [3, 5, 4], false, 1, 5],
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
