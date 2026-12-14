import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'kittu-cotton-bathis.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'kittu-cotton-bathis',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'kittu-cotton-bathis.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.apiKey !== 'your_firebase_web_api_key'
  );
}

export async function signInWithGooglePopup() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Google Sign-In requires your Firebase Web API key for project "kittu-cotton-bathis" in frontend/.env (VITE_FIREBASE_API_KEY, VITE_FIREBASE_APP_ID).'
    );
  }
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  return idToken;
}
