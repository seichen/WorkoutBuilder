// Request limits per visitor address. Counts are kept in memory, so a restart resets them.
import { rateLimit } from 'express-rate-limit';

// How many exercises, and how many workouts, one account may have at a time.
export const MAX_PER_USER = 1000;

const limiter = (limit, options) =>
  rateLimit({
    ...options,
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Wait a few minutes and try again.' },
  });

// A playing workout saves its progress every second, so those saves are counted separately.
const isProgressSave = (req) => req.method === 'PATCH' && /^\/user-workouts\/[^/]+$/.test(req.path);
export const apiLimiter = limiter(600, { skip: isProgressSave }); // everything else under /api
export const progressLimiter = limiter(3000); // enough for three people playing at one address
export const authLimiter = limiter(20); // login and register
export const createLimiter = limiter(60); // saving exercises and workouts
