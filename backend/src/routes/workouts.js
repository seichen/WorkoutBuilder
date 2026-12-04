import { Router } from 'express';
import mongoose from 'mongoose';
import { generateWorkout, GOALS } from '../generator.js';
import { requireAuth } from '../middleware/auth.js';
import { BODY_TYPES, EQUIPMENT, NAME_COLLATION } from '../models/Exercise.js';
import { UserWorkout } from '../models/UserWorkout.js';
import { Workout } from '../models/Workout.js';

export const workouts = Router();

// A step whose exercise has since been deleted comes back with exercise: null.
workouts.get('/', async (req, res) => {
  const results = await Workout.find().populate('exercises.exercise').collation(NAME_COLLATION).sort({ name: 1 });
  res.json(results);
});

const isListOf = (value, allowed) => Array.isArray(value) && value.every((id) => allowed.includes(id));
const ids = (list) => Object.keys(list).map(Number);

// Nothing is stored here, so no login is needed.
workouts.post('/generate', async (req, res) => {
  const { goal, body_types, equipment_types, movement_types = [] } = req.body ?? {};
  const fail = (error) => res.status(400).json({ error });

  if (!Object.hasOwn(GOALS, goal)) return fail('Pick a goal');
  if (!isListOf(body_types, ids(BODY_TYPES)) || !body_types.length) return fail('Pick at least one body type');
  if (!isListOf(equipment_types, ids(EQUIPMENT)) || !equipment_types.length) return fail('Pick at least one equipment option');
  if (!isListOf(movement_types, GOALS[goal].allowed)) return fail(`Those movement types don't apply to ${goal}`);

  res.json(await generateWorkout({ goal, body_types, equipment_types, movement_types }));
});

const isDay = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value); // midnight UTC
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value); // rejects 30 February
};

// Saves the workout. With a date ("YYYY-MM-DD") it is also scheduled for the logged-in user.
workouts.post('/', requireAuth, async (req, res) => {
  const { name, exercises, date } = req.body ?? {};
  // Checked first, so a bad date doesn't leave a saved but unscheduled workout behind.
  if (date != null && !isDay(date)) return res.status(400).json({ error: 'Enter a valid date' });

  const workout = await Workout.create({ name, exercises });
  let session = null;
  if (date != null) {
    try {
      session = await UserWorkout.create({ user: req.userId, workout: workout._id, date });
    } catch (error) {
      await workout.deleteOne(); // so that trying again doesn't save it twice
      throw error;
    }
  }
  res.status(201).json({ workout, session });
});

workouts.delete('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const deleted = mongoose.isValidObjectId(id) && (await Workout.findByIdAndDelete(id));
  if (!deleted) return res.status(404).json({ error: 'Workout not found' });
  res.status(204).end();
});
