export function adminEmails() {
  const raw =
    process.env.ADMIN_EMAILS ||
    process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
    "admin@aura.test,reyansh4975@gurukultheschool.com,reyansh4542@gmail.com";
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string) {
  return adminEmails().includes(email.trim().toLowerCase());
}

export function publicFirebaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
}

export function serviceAccountConfigured() {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
}

export function isLive() {
  return publicFirebaseConfigured() && serviceAccountConfigured();
}

export function paymentsMode(): "razorpay" | "preview" {
  return process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? "razorpay" : "preview";
}

export function delhiveryConfigured() {
  return Boolean(process.env.DELHIVERY_API_TOKEN);
}

export function shippingMode(): "delhivery" | "preview" {
  return delhiveryConfigured() ? "delhivery" : "preview";
}

export function previewPassword() {
  return process.env.ADMIN_PREVIEW_PASSWORD || "aura-preview";
}

export function authSecret() {
  return process.env.AUTH_SECRET || "aura-preview-only-secret";
}
