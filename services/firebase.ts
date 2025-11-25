import { initializeApp, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged, 
  Auth, 
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  Firestore,
  limit
} from 'firebase/firestore';
import { BPOAnalysis, FirestoreReport } from '../types';

// Configuration extraction
const getFirebaseConfig = () => {
  if (typeof window !== 'undefined' && window.__firebase_config) {
    try {
      return JSON.parse(window.__firebase_config);
    } catch (e) {
      console.error("Failed to parse __firebase_config", e);
      return {};
    }
  }
  return {};
};

const initialAuthToken = typeof window !== 'undefined' ? window.__initial_auth_token : null;
export const appId = typeof window !== 'undefined' && window.__app_id ? window.__app_id : 'bpo-quality-app';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const config = getFirebaseConfig();
if (Object.keys(config).length > 0) {
  app = initializeApp(config);
  auth = getAuth(app);
  db = getFirestore(app);
} else {
  console.warn("Firebase configuration not found. Persistence will be disabled.");
}

export const initAuth = (onUserChange: (user: User | null) => void) => {
  if (!auth) {
    onUserChange(null);
    return () => {};
  }

  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (!user) {
      try {
        if (initialAuthToken) {
          await signInWithCustomToken(auth!, initialAuthToken);
        } else {
          await signInAnonymously(auth!);
        }
      } catch (authError) {
        console.error("Firebase Auth Error:", authError);
      }
    }
    onUserChange(auth!.currentUser);
  });

  return unsubscribe;
};

export const saveReportToFirestore = async (userId: string, filename: string, data: BPOAnalysis) => {
  if (!db) return;
  try {
    const reportRef = doc(db, `artifacts/${appId}/users/${userId}/bpo_reports`, crypto.randomUUID());
    await setDoc(reportRef, {
      ...data,
      timestamp: new Date().toISOString(),
      filename: filename,
    });
    console.log("Analysis saved to Firestore.");
  } catch (e) {
    console.error("Error saving analysis to Firestore:", e);
    throw e;
  }
};

export const subscribeToUserReports = (userId: string, callback: (reports: FirestoreReport[]) => void) => {
  if (!db) return () => {};
  
  const q = query(
    collection(db, `artifacts/${appId}/users/${userId}/bpo_reports`),
    orderBy('timestamp', 'desc'),
    limit(20)
  );

  return onSnapshot(q, (snapshot) => {
    const reports = snapshot.docs.map(doc => ({
      ...doc.data(),
    })) as FirestoreReport[];
    callback(reports);
  });
};

export { auth, db };