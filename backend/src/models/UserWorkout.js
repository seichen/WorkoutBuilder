import mongoose from 'mongoose';

// One session: a user doing a workout. The same workout may be scheduled any number of times.
const userWorkoutSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workout: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout', required: true },
    // The day it is scheduled for, stored as midnight UTC. Format it in UTC to get the same day back.
    date: { type: Date, required: true },
    // Empty until the user starts, and until they finish.
    start_time: { type: Date, default: null },
    end_time: {
      type: Date,
      default: null,
      validate: {
        validator(end) {
          return end == null || (this.start_time != null && end >= this.start_time);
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
  },
  { timestamps: true },
);

userWorkoutSchema.index({ user: 1, date: 1 });

export const UserWorkout = mongoose.model('UserWorkout', userWorkoutSchema);
