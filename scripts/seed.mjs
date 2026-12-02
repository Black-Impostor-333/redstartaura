import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    const file = path.join(process.cwd(), name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const index = trimmed.indexOf("=");
      const key = trimmed.slice(0, index).trim();
      let value = trimmed.slice(index + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

loadEnv();

const { cloneSeed } = await import("../lib/catalog.ts");
const seed = cloneSeed();
const fresh = process.argv.includes("--fresh");

async function seedFile() {
  const file = path.join(process.cwd(), ".data", "store.json");
  await mkdir(path.dirname(file), { recursive: true });
  let current = {};
  try {
    current = JSON.parse(await readFile(file, "utf8"));
  } catch {
    current = {};
  }
  const next = {
    products: seed.products,
    inventory: seed.inventory,
    discounts: seed.discounts,
    content: seed.content,
    orders: fresh ? [] : current.orders ?? [],
    checkouts: fresh ? [] : current.checkouts ?? [],
    messages: fresh ? [] : current.messages ?? [],
    users: fresh ? [] : current.users ?? [],
  };
  await writeFile(file, JSON.stringify(next, null, 2));
  console.log(`Wrote the seed catalogue to ${file}.`);
  console.log("Orders, messages, and accounts were kept. Pass --fresh to clear them too.");
}

async function seedFirebase() {
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (!getApps().length) {
    initializeApp({
      credential: cert(parsed),
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  }
  const db = getFirestore();
  for (const product of seed.products) {
    await db.collection("products").doc(product.id).set(product);
  }
  for (const item of seed.inventory) {
    await db.collection("inventory").doc(item.id).set(item);
  }
  for (const discount of seed.discounts) {
    await db.collection("discounts").doc(discount.code).set(discount);
  }
  await db.collection("content").doc("homepage").set(seed.content);
  await db.collection("meta").doc("shop").set({ seeded: true, seededAt: new Date().toISOString() });
  const email = process.argv.find((arg) => arg.startsWith("--claim="))?.slice("--claim=".length);
  if (email) {
    const { getAuth } = await import("firebase-admin/auth");
    const user = await getAuth().getUserByEmail(email);
    await getAuth().setCustomUserClaims(user.uid, { admin: true });
    console.log(`Set the admin claim on ${email}. Ask them to sign out and back in.`);
  }
  console.log(`Seeded Firestore project ${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.`);
}

if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
  await seedFirebase();
} else {
  console.log("No Firebase service account in the environment. Seeding the local preview store.");
  await seedFile();
}

console.log("Listed: AURA ZEST ₹100, AURA BLOOM ₹100, AURA STILL ₹120.");
console.log("Unlisted placeholders at ₹150: STILL FRESH, LUXE, STILL DARK.");
