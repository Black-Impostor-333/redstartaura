import { ShopError } from "@/lib/server/errors";
import { isLive } from "@/lib/server/mode";

type AdminApp = import("firebase-admin/app").App;
type ServiceAccount = import("firebase-admin/app").ServiceAccount;

let appPromise: Promise<AdminApp> | null = null;

function loadApp() {
  if (!isLive()) {
    return Promise.reject(new ShopError("Firebase is not configured.", 500));
  }
  if (!appPromise) {
    appPromise = (async () => {
      const { cert, getApps, initializeApp } = await import("firebase-admin/app");
      const existing = getApps()[0];
      if (existing) return existing;
      let parsed: ServiceAccount;
      try {
        parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "") as ServiceAccount;
      } catch {
        throw new ShopError("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.", 500);
      }
      return initializeApp({
        credential: cert(parsed),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      });
    })().catch((error) => {
      appPromise = null;
      throw error;
    });
  }
  return appPromise;
}

export async function adminDb() {
  await loadApp();
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore();
}

export async function adminAuth() {
  await loadApp();
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth();
}

export async function adminBucket() {
  await loadApp();
  const { getStorage } = await import("firebase-admin/storage");
  return getStorage().bucket();
}
