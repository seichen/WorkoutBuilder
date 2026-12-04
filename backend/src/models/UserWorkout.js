import mongoose from 'mongoose';

// One session: a user playing a workout. The same workout may be played any number of times.
const userWorkoutSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workout: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout', required: true },
    start_time: { type: Date, required: true, default: Date.now },
    // Empty until the user finishes.
    end_time: {
      type: Date,
      default: null,
      validate: {
        validator(end) {
          return end == null || end >= this.start_time;
        },
        message: 'A workout can only end after it has started',
      },
    },
    // Index into the workout's exercises of the one the user is on.
    position: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: '{PATH} must be a whole number' },
    },
    // The set of it they are on, counted from 1. Unset until the player saves one.
    // (Not called `set`, which is a method every document has.)
    set_number: {
      type: Number,
      default: null,
      min: 1,
      validate: { validator: (value) => value == null || Number.isInteger(value), message: '{PATH} must be a whole number' },
    },
    // True during the rest that leads into that set.
    resting: { type: Boolean, required: true, default: false },
    // Time spent on that set or rest, not counting pauses or time away.
    elapsed_ms: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: '{PATH} must be a whole number' },
    },
  },
  { timestamps: true },
);

userWorkoutSchema.index({ user: 1, workout: 1, end_time: 1 });
userWorkoutSchema.index({ user: 1, start_time: -1, _id: -1 }); // the history's order

export const UserWorkout = mongoose.model('UserWorkout', userWorkoutSchema);
