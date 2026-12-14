import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(uri = env.mongodbUri) {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
