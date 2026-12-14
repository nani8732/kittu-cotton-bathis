import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp = null;

export function getFirebaseAdmin() {
  if (firebaseApp) return firebaseApp;

  const { projectId, clientEmail, privateKey } = env.firebase;
  if (projectId && clientEmail && privateKey && !privateKey.includes('YOUR_PRIVATE_KEY_HERE')) {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
    return firebaseApp;
  }

  if (projectId) {
    firebaseApp = admin.initializeApp({ projectId });
    return firebaseApp;
  }

  return null;
}

export async function verifyFirebaseIdToken(idToken) {
  const app = getFirebaseAdmin();
  if (app) {
    return admin.auth(app).verifyIdToken(idToken);
  }
  throw new Error(
    `Firebase Admin SDK is not configured for project "${env.firebase.projectId}".`
  );
}
