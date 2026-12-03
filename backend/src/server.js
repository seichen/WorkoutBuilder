import express from 'express';
import { connect } from './db.js';
import { Exercise } from './models/Exercise.js';
import { exercises } from './routes/exercises.js';

const PORT = process.env.PORT ?? 3001;

const app = express();
app.use(express.json());
app.use('/api/exercises', exercises);

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ error: message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'An exercise with that name already exists' });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

await connect();
await Exercise.init(); // make sure the unique name index exists before taking writes
app.listen(PORT, '127.0.0.1', () => console.log(`API listening on http://127.0.0.1:${PORT}`));
