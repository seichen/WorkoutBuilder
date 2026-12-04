// Gives an existing account admin rights: node src/make-admin.js you@example.com
// Add --remove to take them away.
import mongoose from 'mongoose';
import { connect } from './db.js';
import { EMAIL_COLLATION, User } from './models/User.js';

const [email, flag] = process.argv.slice(2);
if (!email || (flag && flag !== '--remove')) {
  console.error('Usage: node src/make-admin.js <email> [--remove]');
  process.exit(1);
}

await connect();
const user = await User.findOneAndUpdate({ email }, { is_admin: !flag }, { collation: EMAIL_COLLATION });
console.log(user ? `${user.email} is ${flag ? 'no longer' : 'now'} an admin.` : `No account for ${email}.`);
if (!user) process.exitCode = 1;
await mongoose.disconnect();
