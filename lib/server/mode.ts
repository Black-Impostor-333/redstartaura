export function adminEmails() {
  const raw = process.env.ADMIN_EMAILS || process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin@aura.test";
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
  return process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
    ? "razorpay"
    : "preview";
}

export function shiprocketConfigured() {
  return Boolean(process.env.SHIPROCKET_TOKEN || (process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD));
}

export function shippingMode(): "shiprocket" | "preview" {
  return shiprocketConfigured() ? "shiprocket" : "preview";
}

export function previewPassword() {
  return process.env.ADMIN_PREVIEW_PASSWORD || "aura-preview";
}

export function authSecret() {
  return process.env.AUTH_SECRET || "aura-preview-only-secret";
}
