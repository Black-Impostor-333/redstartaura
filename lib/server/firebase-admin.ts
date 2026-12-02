import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { ShopError } from "@/lib/server/errors";
import { isLive } from "@/lib/server/mode";

function init() {
  if (!isLive()) throw new ShopError("Firebase is not configured.", 500);
  if (getApps().length) return getApps()[0];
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
}

export function adminDb() {
  init();
  return getFirestore();
}

export function adminAuth() {
  init();
  return getAuth();
}

export function adminBucket() {
  init();
  return getStorage().bucket();
}
