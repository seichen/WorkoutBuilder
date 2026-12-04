import mongoose from 'mongoose';

// Not 0 indexed because 0 is falsy, and may cause issues down the road.

// "static" covers holds such as planks, which are neither push nor pull.
export const MOVEMENT_TYPES = {
  1: 'push',
  2: 'pull',
  3: 'static',
  4: 'cardio',
  5: 'dynamic'
};

export const MUSCLE_GROUPS = {
  1: 'chest',
  2: 'back',
  3: 'shoulders',
  4: 'biceps',
  5: 'triceps',
  6: 'forearms',
  7: 'core',
  8: 'quads',
  9: 'hamstrings',
  10: 'glutes',
  11: 'calves',
};

export const BODY_TYPES = {
  1: 'upper',
  2: 'lower',
  3: 'full'
};

export const EQUIPMENT = {
  0: 'bodyweight', // 0 indexed because we can use this falsy as "no equipment"
  1: 'barbell',
  2: 'dumbbell',
  3: 'kettlebell',
  4: 'resistance band',
  5: 'machine',
};

// Case-insensitive, so "Bench Press" and "bench press" count as the same name.
export const NAME_COLLATION = { locale: 'en', strength: 2 };

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    movement_type: { type: Number, required: true, enum: Object.keys(MOVEMENT_TYPES).map(Number) },
    muscle_groups: {
      type: [{ type: Number, enum: Object.keys(MUSCLE_GROUPS).map(Number) }],
      set: (groups) => (Array.isArray(groups) ? [...new Set(groups)] : groups), // so the list can't be padded
      validate: { validator: (groups) => groups.length > 0, message: 'Pick at least one muscle group' }
    },
    is_compound: { type: Boolean, required: true, default: false },
    body_type: { type: Number, required: true, enum: Object.keys(BODY_TYPES).map(Number) },
    equipment: { type: Number, default: 0, enum: Object.keys(EQUIPMENT).map(Number) },
    is_stretch: { type: Boolean, required: true, default: false },
    // Who created it. Empty for seeded exercises, which only admins can delete.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

exerciseSchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION });
exerciseSchema.index({ user: 1 }); // for counting what an account has

export const Exercise = mongoose.model('Exercise', exerciseSchema);
