import express from 'express';
import { connect } from './db.js';
import { apiLimiter } from './limits.js';
import { Exercise } from './models/Exercise.js';
import { User } from './models/User.js';
import { UserWorkout } from './models/UserWorkout.js';
import { auth } from './routes/auth.js';
import { exercises } from './routes/exercises.js';
import { userWorkouts } from './routes/userWorkouts.js';
import { workouts } from './routes/workouts.js';

const PORT = process.env.PORT ?? 3001;
// Only this machine, unless told otherwise. The Docker setup needs 0.0.0.0.
const HOST = process.env.HOST ?? '127.0.0.1';

const app = express();
// Which proxies may report the visitor's address, which the rate limits count by.
app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback');
app.use('/api', apiLimiter);
app.use(express.json());
app.use('/api/auth', auth);
app.use('/api/exercises', exercises);
app.use('/api/workouts', workouts);
app.use('/api/user-workouts', userWorkouts);

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ error: message });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

await connect();
await Promise.all([Exercise.init(), User.init(), UserWorkout.init()]); // make sure the unique indexes exist before taking writes
app.listen(PORT, HOST, () => console.log(`API listening on http://${HOST}:${PORT}`));
