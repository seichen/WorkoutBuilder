import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { Exercise, MOVEMENT_TYPES, MUSCLE_GROUPS, NAME_COLLATION, BODY_TYPES, EQUIPMENT } from '../models/Exercise.js';

export const exercises = Router();

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter({ name, movement_types, muscle_groups, is_compound, body_types, equipment_types, is_stretch }) {
  // Everything is a multi-select so we check in lists
  const filter = {};

  if (name) filter.name = { $regex: escapeRegex(String(name)), $options: 'i' };

  if (movement_types) filter.movement_type = { $in: (movement_types ?? '').split(',').map(Number) };

  // Comma-separated; an exercise matches if it works any of the listed groups.
  if (muscle_groups) filter.muscle_groups = { $in: (muscle_groups ?? '').split(',').map(Number) };

  if (is_compound === 'true') filter.is_compound = true;
  if (is_compound === 'false') filter.is_compound = false;

  if (body_types) filter.body_type = { $in: (body_types ?? '').split(',').map(Number) };

  if (equipment_types) filter.equipment = { $in: (equipment_types ?? '').split(',').map(Number) };

  if (is_stretch === 'true') filter.is_stretch = true;
  if (is_stretch === 'false') filter.is_stretch = false;

  return filter;
}

// The allowed values, so the frontend doesn't keep its own copy. So lists can't get out of sync and cause an error.
exercises.get('/options', (req, res) => {
  res.json({ movement_types: MOVEMENT_TYPES, muscle_groups: MUSCLE_GROUPS, body_types: BODY_TYPES, equipment_types: EQUIPMENT });
});

exercises.get('/', async (req, res) => {
  const results = await Exercise.find(buildFilter(req.query))
    .collation(NAME_COLLATION)
    .sort({ name: 1 });
  res.json(results);
});

exercises.post('/', requireAuth, async (req, res) => {
  try {
    const { name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch } = req.body ?? {};
    const created = await Exercise.create({ name, movement_type, muscle_groups, is_compound, body_type, equipment, is_stretch });
    res.status(201).json(created);
  } catch (error) {
    // this error is no longer in the middleware
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An exercise with that name already exists' });
    }
    next(error);
  }
});

exercises.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const deleted = mongoose.isValidObjectId(id) && (await Exercise.findByIdAndDelete(id));
  if (!deleted) return res.status(404).json({ error: 'Exercise not found' });
  res.status(204).end();
});

exercises.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ error: 'An exercise with that name already exists' });
  }
  next(err);
});
