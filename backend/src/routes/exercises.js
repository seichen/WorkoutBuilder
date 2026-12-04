import { Router } from 'express';
import mongoose from 'mongoose';
import { createLimiter, MAX_PER_USER } from '../limits.js';
import { canChange, requireAuth } from '../middleware/auth.js';
import { Exercise, MOVEMENT_TYPES, MUSCLE_GROUPS, NAME_COLLATION, BODY_TYPES, EQUIPMENT } from '../models/Exercise.js';
import { Workout } from '../models/Workout.js';
import { paginate } from '../paging.js';

export const exercises = Router();

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "1,2" to [1, 2]. A repeated parameter arrives as an array, which String joins the same way.
const numbers = (value) => String(value).split(',').map(Number).filter(Number.isInteger);

function buildFilter({ name, movement_types, muscle_groups, is_compound, body_types, equipment_types, is_stretch }) {
  // Everything is a multi-select so we check in lists
  const filter = {};

  if (name) filter.name = { $regex: escapeRegex(String(name)), $options: 'i' };

  if (movement_types) filter.movement_type = { $in: numbers(movement_types) };

  // Comma-separated; an exercise matches if it works any of the listed groups.
  if (muscle_groups) filter.muscle_groups = { $in: numbers(muscle_groups) };

  if (is_compound === 'true') filter.is_compound = true;
  if (is_compound === 'false') filter.is_compound = false;

  if (body_types) filter.body_type = { $in: numbers(body_types) };

  if (equipment_types) filter.equipment = { $in: numbers(equipment_types) };

  if (is_stretch === 'true') filter.is_stretch = true;
  if (is_stretch === 'false') filter.is_stretch = false;

  return filter;
}

// The allowed values, so the frontend doesn't keep its own copy. So lists can't get out of sync and cause an error.
exercises.get('/options', (req, res) => {
  res.json({ movement_types: MOVEMENT_TYPES, muscle_groups: MUSCLE_GROUPS, body_types: BODY_TYPES, equipment_types: EQUIPMENT });
});

exercises.get('/', async (req, res) => {
  const query = Exercise.find(buildFilter(req.query)).collation(NAME_COLLATION).sort({ name: 1 }); // names are unique
  const results = await paginate(query, req.query);
  res.json(results);
});

exercises.post('/', createLimiter, requireAuth, async (req, res) => {
  const { name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch } = req.body ?? {};
  if ((await Exercise.countDocuments({ user: req.userId })) >= MAX_PER_USER) {
    return res.status(403).json({ error: `You've reached the limit of ${MAX_PER_USER} exercises. Delete some to add more.` });
  }
  const created = await Exercise.create({ name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch, user: req.userId });
  res.status(201).json(created);
});

exercises.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const exercise = mongoose.isValidObjectId(id) && (await Exercise.findById(id));
  if (!exercise) return res.status(404).json({ error: 'Exercise not found' });
  if (!canChange(req, exercise)) return res.status(403).json({ error: 'You can only delete exercises you created' });
  // Deleting it would leave a hole in other people's workouts.
  if (!req.isAdmin && (await Workout.exists({ 'exercises.exercise': exercise._id, user: { $ne: req.userId } }))) {
    return res.status(409).json({ error: "Other people's workouts use this exercise, so only an admin can delete it" });
  }
  await exercise.deleteOne();
  res.status(204).end();
});

exercises.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ error: 'An exercise with that name already exists' });
  }
  next(err);
});
