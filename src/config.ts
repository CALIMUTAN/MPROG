// Flip to false after the Firebase steps are done and the ESP32 firmware is updated.
export const USE_MOCK: boolean = true;

// Firebase console > Project settings > Your apps > Web app (</>) > SDK config.
export const firebaseConfig = {
  apiKey: "YOUR_WEB_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "YOUR_DATABASE_URL",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID",
};