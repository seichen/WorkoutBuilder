import mongoose from 'mongoose';
import { Exercise, MOVEMENT_TYPES, NAME_COLLATION } from './Exercise.js';

const wholeNumber = { validator: (value) => value == null || Number.isInteger(value), message: '{PATH} must be a whole number' };

// Movement types counted in reps or timed. Types in neither list (dynamic) may use either one.
const REP_TYPES = ['push', 'pull'];
const TIMED_TYPES = ['static', 'cardio'];

export const MAX_STEPS = 50;

// One step of a workout: sets of either reps or a duration.
const workoutExerciseSchema = new mongoose.Schema(
  {
    exercise: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', required: true },
    sets: { type: Number, required: true, default: 1, min: 1, validate: wholeNumber },
    reps: { type: Number, min: 1, validate: wholeNumber },
    duration_seconds: { type: Number, min: 1, validate: wholeNumber },
    // Taken between sets, and again after the last one.
    rest_seconds: { type: Number, required: true, default: 60, min: 0, validate: wholeNumber },
  },
  { _id: false },
);

workoutExerciseSchema.pre('validate', async function () {
  if (!this.exercise) return; // "required" reports this
  const found = await Exercise.findById(this.exercise).select('movement_type').lean();
  if (!found) return this.invalidate('exercise', 'Exercise not found');

  const type = MOVEMENT_TYPES[found.movement_type];
  const hasReps = this.reps != null;
  const hasDuration = this.duration_seconds != null;

  if (REP_TYPES.includes(type)) {
    if (!hasReps) this.invalidate('reps', `A ${type} exercise needs reps`);
    if (hasDuration) this.invalidate('duration_seconds', `A ${type} exercise uses reps, not a duration`);
  } else if (TIMED_TYPES.includes(type)) {
    if (!hasDuration) this.invalidate('duration_seconds', `A ${type} exercise needs a duration`);
    if (hasReps) this.invalidate('reps', `A ${type} exercise uses a duration, not reps`);
  } else if (hasReps === hasDuration) {
    this.invalidate('reps', `A ${type} exercise needs either reps or a duration`);
  }
});

const workoutSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    // Done in array order. The same exercise may appear more than once.
    exercises: {
      type: [workoutExerciseSchema],
      validate: [
        { validator: (items) => items.length > 0, message: 'Add at least one exercise' },
        { validator: (items) => items.length <= MAX_STEPS, message: `A workout can have at most ${MAX_STEPS} exercises` },
      ],
    },
    // Who created it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

workoutSchema.index({ name: 1, _id: 1 }, { collation: NAME_COLLATION }); // the list's order
workoutSchema.index({ user: 1 }); // for counting what an account has

export const Workout = mongoose.model('Workout', workoutSchema);
