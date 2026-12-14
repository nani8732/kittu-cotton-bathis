import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { getFirebaseAdmin } from './config/firebase.js';
import { createApp } from './app.js';
import { seedDatabase } from './utils/seed.js';

async function startLocalPreview() {
  let uri = env.mongodbUri;
  try {
    await connectDB(uri);
    console.log(`Connected to MongoDB: ${uri}`);
  } catch {
    console.log('Local MongoDB not detected on 27017 — starting embedded MongoMemoryServer...');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    await connectDB(uri);
    console.log(`Embedded MongoDB started at ${uri}`);
  }

  await seedDatabase();
  getFirebaseAdmin();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Cotton Wicks Store API listening on http://localhost:${env.port}`);
  });
}

startLocalPreview().catch((err) => {
  console.error('Failed to start local server:', err);
  process.exit(1);
});
