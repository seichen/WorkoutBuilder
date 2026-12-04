import { Router } from 'express';
import { authLimiter } from '../limits.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { EMAIL_COLLATION, THEMES, User } from '../models/User.js';
import { hashPassword, verifyPassword } from '../password.js';

export const auth = Router();

// Checked against when no user matches, so unknown emails take as long as wrong passwords.
const DUMMY_HASH = await hashPassword('no such user');

auth.post('/register', authLimiter, async (req, res) => {
  const { fname, lname, email, password } = req.body ?? {};
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be 8 to 128 characters' });
  }
  const user = await User.create({ fname, lname, email, passhash: await hashPassword(password) });
  res.status(201).json({ token: signToken(user), user });
});

auth.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  // Strings only, so an object such as { "$ne": null } can't reach the query.
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = await User.findOne({ email: email.trim() }).collation(EMAIL_COLLATION).select('+passhash');
  const matches = await verifyPassword(password, user?.passhash ?? DUMMY_HASH);
  if (!user || !matches) return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: signToken(user), user });
});

auth.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  res.json(user);
});

// The theme is the only thing people can change about themselves. Name the fields one by one,
// so a request can never set is_admin.
auth.patch('/me', requireAuth, async (req, res) => {
  const { theme } = req.body ?? {};
  if (!Object.keys(THEMES).map(Number).includes(theme)) {
    return res.status(400).json({ error: 'Theme must be 1 (light) or 2 (dark)' });
  }
  const user = await User.findByIdAndUpdate(req.userId, { theme }, { returnDocument: 'after' });
  if (!user) return res.status(401).json({ error: 'Please log in' });
  res.json(user);
});

auth.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ error: 'An account with that email already exists' });
  }
  next(err);
});
