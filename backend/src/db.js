import mongoose from 'mongoose';

const MONGO_URL = process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27018/workout_builder';

export async function connect() {
  await mongoose.connect(MONGO_URL, { serverSelectionTimeoutMS: 5000 });
}
