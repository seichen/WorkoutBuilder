import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { UserWorkout } from '../models/UserWorkout.js';
import { Workout } from '../models/Workout.js';

// The logged-in user's sessions. Nobody can see or change anyone else's.
export const userWorkouts = Router();
userWorkouts.use(requireAuth);

const findWorkout = (id) => mongoose.isValidObjectId(id) && Workout.findById(id).select('exercises').lean();

// Starts playing a workout. An unfinished session of it is picked up again instead.
userWorkouts.post('/', async (req, res) => {
  const workout = await findWorkout(req.body?.workout);
  if (!workout) return res.status(404).json({ error: 'Workout not found' });

  const filter = { user: req.userId, workout: workout._id, end_time: null };
  const unfinished = await UserWorkout.findOne(filter).sort({ start_time: -1 });
  if (unfinished) return res.json(unfinished);

  res.status(201).json(await UserWorkout.create({ user: req.userId, workout: workout._id }));
});

// Records progress: `position`, and `finished: true` at the end. The server sets the times.
userWorkouts.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const session = mongoose.isValidObjectId(id) && (await UserWorkout.findOne({ _id: id, user: req.userId }));
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.end_time) return res.status(409).json({ error: 'This workout is already finished' });

  const { position, finished } = req.body ?? {};
  if (position !== undefined) {
    const workout = await findWorkout(session.workout);
    if (!workout) return res.status(404).json({ error: 'Workout not found' });
    if (!Number.isInteger(position) || position < 0 || position >= workout.exercises.length) {
      return res.status(400).json({ error: 'That exercise is not in this workout' });
    }
    session.position = position;
  }
  if (finished === true) session.end_time = new Date();

  await session.save();
  res.json(session);
});
