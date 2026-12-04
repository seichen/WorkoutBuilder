import { Router } from 'express';
import mongoose from 'mongoose';
import { generateWorkout, GOALS } from '../generator.js';
import { createLimiter, MAX_PER_USER } from '../limits.js';
import { canChange, requireAuth } from '../middleware/auth.js';
import { BODY_TYPES, EQUIPMENT, NAME_COLLATION } from '../models/Exercise.js';
import { MAX_STEPS, Workout } from '../models/Workout.js';
import { paginate } from '../paging.js';

export const workouts = Router();

// A step whose exercise has since been deleted comes back with exercise: null.
workouts.get('/', async (req, res) => {
  // Names can repeat, so _id settles the order between pages.
  const query = Workout.find().populate('exercises.exercise').collation(NAME_COLLATION).sort({ name: 1, _id: 1 });
  const results = await paginate(query, req.query);
  res.json(results);
});

// Same shape as one entry of the list above.
workouts.get('/:id', async (req, res) => {
  const { id } = req.params;
  const workout = mongoose.isValidObjectId(id) && (await Workout.findById(id).populate('exercises.exercise'));
  if (!workout) return res.status(404).json({ error: 'Workout not found' });
  res.json(workout);
});

const isListOf = (value, allowed) => Array.isArray(value) && value.every((id) => allowed.includes(id));
const ids = (list) => Object.keys(list).map(Number);

// Nothing is stored here, but the generator is for logged-in users only.
workouts.post('/generate', requireAuth, async (req, res) => {
  const { goal, body_types, equipment_types, movement_types = [] } = req.body ?? {};
  const fail = (error) => res.status(400).json({ error });

  if (!Object.hasOwn(GOALS, goal)) return fail('Pick a goal');
  if (!isListOf(body_types, ids(BODY_TYPES)) || !body_types.length) return fail('Pick at least one body type');
  if (!isListOf(equipment_types, ids(EQUIPMENT)) || !equipment_types.length) return fail('Pick at least one equipment option');
  if (!isListOf(movement_types, GOALS[goal].allowed)) return fail(`Those movement types don't apply to ${goal}`);

  res.json(await generateWorkout({ goal, body_types, equipment_types, movement_types }));
});

// Checked before saving, because every step is looked up before the model's own limit applies.
const tooLong = (steps) => Array.isArray(steps) && steps.length > MAX_STEPS;
const TOO_LONG = { error: `A workout can have at most ${MAX_STEPS} exercises` };

workouts.post('/', createLimiter, requireAuth, async (req, res) => {
  const { name, exercises } = req.body ?? {};
  if (tooLong(exercises)) return res.status(400).json(TOO_LONG);

  if ((await Workout.countDocuments({ user: req.userId })) >= MAX_PER_USER) {
    return res.status(403).json({ error: `You've reached the limit of ${MAX_PER_USER} workouts. Delete some to save more.` });
  }

  const workout = await Workout.create({ name, exercises, user: req.userId });
  res.status(201).json(workout);
});

// Replaces the name and steps. Who created it stays the same.
workouts.put('/:id', createLimiter, requireAuth, async (req, res) => {
  const { id } = req.params;
  const { name, exercises = [] } = req.body ?? {};
  if (tooLong(exercises)) return res.status(400).json(TOO_LONG);

  const workout = mongoose.isValidObjectId(id) && (await Workout.findById(id));
  if (!workout) return res.status(404).json({ error: 'Workout not found' });
  if (!canChange(req, workout)) return res.status(403).json({ error: 'You can only edit workouts you created' });
  workout.set({ name, exercises });
  await workout.save();
  res.json(workout);
});

workouts.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const workout = mongoose.isValidObjectId(id) && (await Workout.findById(id));
  if (!workout) return res.status(404).json({ error: 'Workout not found' });
  if (!canChange(req, workout)) return res.status(403).json({ error: 'You can only delete workouts you created' });
  await workout.deleteOne();
  res.status(204).end();
});
