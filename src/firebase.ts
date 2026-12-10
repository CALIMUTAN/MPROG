// Only loaded when USE_MOCK is false.
import { initializeApp, getApps } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import { getDatabase } from "firebase/database";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { firebaseConfig } from "./config";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// Exists at runtime in React Native, but is missing from Firebase's TypeScript typings.
const getRNPersistence = (FirebaseAuth as any).getReactNativePersistence;

let auth: FirebaseAuth.Auth;
try {
  auth = FirebaseAuth.initializeAuth(app, { persistence: getRNPersistence(AsyncStorage) });
} catch {
  auth = FirebaseAuth.getAuth(app); // already initialised (fast refresh) or persistence unavailable
}

export { auth };
export const db = getDatabase(app);