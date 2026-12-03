import { Router } from 'express';
import mongoose from 'mongoose';
import { Exercise, MOVEMENT_TYPES, MUSCLE_GROUPS, NAME_COLLATION } from '../models/Exercise.js';

export const exercises = Router();

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter({ name, movement_type, muscle_groups, is_compound }) {
  const filter = {};
  if (name) filter.name = { $regex: escapeRegex(String(name)), $options: 'i' };
  if (movement_type) filter.movement_type = String(movement_type);
  // Comma-separated; an exercise matches if it works any of the listed groups.
  if (muscle_groups) filter.muscle_groups = { $in: String(muscle_groups).split(',') };
  if (is_compound === 'true') filter.is_compound = true;
  if (is_compound === 'false') filter.is_compound = false;
  return filter;
}

// The allowed values, so the frontend doesn't keep its own copy.
exercises.get('/options', (req, res) => {
  res.json({ movement_types: MOVEMENT_TYPES, muscle_groups: MUSCLE_GROUPS });
});

exercises.get('/', async (req, res) => {
  const results = await Exercise.find(buildFilter(req.query))
    .collation(NAME_COLLATION)
    .sort({ name: 1 });
  res.json(results);
});

exercises.post('/', async (req, res) => {
  const { name, movement_type, muscle_groups, is_compound } = req.body ?? {};
  const created = await Exercise.create({ name, movement_type, muscle_groups, is_compound });
  res.status(201).json(created);
});

exercises.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const deleted = mongoose.isValidObjectId(id) && (await Exercise.findByIdAndDelete(id));
  if (!deleted) return res.status(404).json({ error: 'Exercise not found' });
  res.status(204).end();
});
