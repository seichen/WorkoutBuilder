import mongoose from 'mongoose';

// "static" covers holds such as planks, which are neither push nor pull.
export const MOVEMENT_TYPES = ['push', 'pull', 'static'];

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
];

// Case-insensitive, so "Bench Press" and "bench press" count as the same name.
export const NAME_COLLATION = { locale: 'en', strength: 2 };

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    movement_type: { type: String, required: true, enum: MOVEMENT_TYPES },
    muscle_groups: {
      type: [{ type: String, enum: MUSCLE_GROUPS }],
      validate: [(groups) => groups.length > 0, 'Pick at least one muscle group'],
    },
    is_compound: { type: Boolean, required: true, default: false },
  },
  { timestamps: true },
);

exerciseSchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION });

export const Exercise = mongoose.model('Exercise', exerciseSchema);
