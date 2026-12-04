import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

// Stored as "salt:hash", both hex.
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, passhash) {
  const [salt, hash] = passhash.split(':');
  const candidate = await scryptAsync(password, salt, KEY_LENGTH);
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}
