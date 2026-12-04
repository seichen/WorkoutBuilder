import { Router } from 'express';
import mongoose from 'mongoose';
import { progressLimiter } from '../limits.js';
import { requireAuth } from '../middleware/auth.js';
import { UserWorkout } from '../models/UserWorkout.js';
import { Workout } from '../models/Workout.js';
import { paginate } from '../paging.js';

// The logged-in user's sessions. Nobody can see or change anyone else's.
export const userWorkouts = Router();
userWorkouts.patch('/:id', progressLimiter);
userWorkouts.use(requireAuth);

const findWorkout = (id) => mongoose.isValidObjectId(id) && Workout.findById(id).select('exercises').lean();

// The user's history, newest first. A session of a since deleted workout comes back with workout: null.
userWorkouts.get('/', async (req, res) => {
  // _id settles the order between sessions that started at the same moment.
  const query = UserWorkout.find({ user: req.userId })
    .populate('workout', 'name exercises')
    .sort({ start_time: -1, _id: -1 });
  res.json(await paginate(query, req.query));
});

// Starts playing a workout. `mode: 'new'` makes a session. `mode: 'resume'` picks up the unfinished
// one whose id is in `session`. A user may have any number of unfinished sessions of a workout.
userWorkouts.post('/', async (req, res) => {
  const { workout: workoutId, mode, session: id } = req.body ?? {};
  if (mode !== 'new' && mode !== 'resume') return res.status(400).json({ error: 'mode must be new or resume' });
  const workout = await findWorkout(workoutId);
  if (!workout) return res.status(404).json({ error: 'Workout not found' });

  if (mode === 'new') {
    return res.status(201).json(await UserWorkout.create({ user: req.userId, workout: workout._id }));
  }
  const filter = { _id: id, user: req.userId, workout: workout._id };
  const session = mongoose.isValidObjectId(id) && (await UserWorkout.findOne(filter));
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.end_time) return res.status(409).json({ error: 'This workout is already finished' });
  res.json(session);
});

// Records progress: `position`, `set_number`, `resting`, `elapsed_ms`, and `finished: true` at the end.
// The server sets the start and end times. The player calls this every second.
userWorkouts.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const session = mongoose.isValidObjectId(id) && (await UserWorkout.findOne({ _id: id, user: req.userId }));
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.end_time) return res.status(409).json({ error: 'This workout is already finished' });

  const { position, set_number, resting, elapsed_ms, finished } = req.body ?? {};
  if (position !== undefined) {
    const workout = await findWorkout(session.workout);
    if (!workout) return res.status(404).json({ error: 'Workout not found' });
    if (!Number.isInteger(position) || position < 0 || position >= workout.exercises.length) {
      return res.status(400).json({ error: 'That exercise is not in this workout' });
    }
    session.position = position;
  }
  if (set_number !== undefined) session.set_number = set_number;
  if (resting !== undefined) session.resting = resting;
  if (elapsed_ms !== undefined) session.elapsed_ms = elapsed_ms;
  if (finished === true) session.end_time = new Date();

  await session.save();
  res.json(session);
});
