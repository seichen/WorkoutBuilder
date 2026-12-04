import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const { JWT_SECRET } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is not set. Copy backend/.env.example to backend/.env and fill it in.');

export const signToken = (user) =>
  jwt.sign({}, JWT_SECRET, { algorithm: 'HS256', subject: user.id, expiresIn: '1d' });

// Expects "Authorization: Bearer <token>" and sets req.userId and req.isAdmin.
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Please log in' });

  try {
    req.userId = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }).sub;
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or has expired.' });
  }

  // Looked up each time, so removing a user or their admin rights takes effect at once.
  const user = await User.findById(req.userId).select('is_admin').lean();
  if (!user) return res.status(401).json({ error: 'Please log in' });
  req.isAdmin = user.is_admin === true;
  next();
}

// People may change what they created, and admins may change anything.
export const canChange = (req, doc) => req.isAdmin || String(doc.user) === req.userId;
