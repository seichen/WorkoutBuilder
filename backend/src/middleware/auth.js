import jwt from 'jsonwebtoken';

const { JWT_SECRET } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is not set. Copy backend/.env.example to backend/.env and fill it in.');

export const signToken = (user) =>
  jwt.sign({}, JWT_SECRET, { algorithm: 'HS256', subject: user.id, expiresIn: '1d' });

// Expects "Authorization: Bearer <token>" and sets req.userId.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Please log in' });

  try {
    req.userId = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }).sub;
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' });
  }
  next();
}
