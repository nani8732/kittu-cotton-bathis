import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { getFirebaseAdmin } from './config/firebase.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
    console.log(`MongoDB connected: ${env.mongodbUri}`);

    getFirebaseAdmin();

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Cotton Wicks Store API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start Cotton Wicks Store backend:', err);
    process.exit(1);
  }
}

startServer();
