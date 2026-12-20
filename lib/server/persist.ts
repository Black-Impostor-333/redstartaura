import { mkdir, readFile, rename, stat, writeFile } from "fs/promises";
import path from "path";
import { cloneSeed, seedProducts } from "@/lib/catalog";
import { withHouseOffers } from "@/lib/pricing";
import { isLive, previewPassword } from "@/lib/server/mode";
import { hashPassword } from "@/lib/server/password";
import type {
  CheckoutSession,
  ContactMessage,
  DiscountCode,
  HomeContent,
  InventoryItem,
  Order,
  Product,
  StoredUser,
} from "@/lib/types";

export type AppState = {
  products: Product[];
  inventory: InventoryItem[];
  discounts: DiscountCode[];
  content: HomeContent;
  orders: Order[];
  checkouts: CheckoutSession[];
  messages: ContactMessage[];
  users: StoredUser[];
};

const dataFile = path.join(process.cwd(), ".data", "store.json");
const tmpFile = path.join("/tmp", "aura-preview-store.json");

let memoryState: AppState | null = null;
let chain: Promise<unknown> = Promise.resolve();

function isReadOnlyError(error: unknown) {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM" || code === "ENOTDIR" || code === "EISDIR";
}

function enqueue<T>(task: () => Promise<T>) {
  const run = chain.then(task, task);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function freshState(): AppState {
  const seed = cloneSeed();
  return { ...seed, orders: [], checkouts: [], messages: [], users: [] };
}

function normalizeProduct(product: Product): Product {
  return { ...product, comingSoon: Boolean(product.comingSoon) };
}

/** Seed ids whose listing copy/price should refresh from the catalogue seed. */
const SEED_SYNC_IDS = new Set([
  "aura-zest",
  "aura-bloom",
  "aura-still",
  "aura-mystique",
  "aura-exomyst",
  "aura-ocean-mist",
  "aura-still-exocool",
]);

/** Keep existing catalogue rows, and add any new seed fragrances that are missing. */
function mergeProducts(stored: Product[] | undefined): Product[] {
  const seed = cloneSeed().products;
  if (!Array.isArray(stored) || !stored.length) return seed.map(normalizeProduct);
  const byId = new Map(stored.map((product) => [product.id, normalizeProduct(product)]));
  // Drop the short-lived Zest Mystique id — the bottle is Mystique, not a fresh Zest lane.
  byId.delete("aura-zest-mystique");
  for (const product of seedProducts) {
    const next = normalizeProduct(product);
    if (!byId.has(product.id) || SEED_SYNC_IDS.has(product.id)) {
      byId.set(product.id, next);
    }
  }
  return [...byId.values()].sort((left, right) => left.position - right.position);
}

function hydrate(parsed: Partial<AppState> | null): AppState {
  const seed = cloneSeed();
  if (!parsed) return freshState();
  return {
    products: mergeProducts(parsed.products as Product[] | undefined),
    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : seed.inventory,
    discounts: withHouseOffers(Array.isArray(parsed.discounts) ? parsed.discounts : seed.discounts),
    content: { ...seed.content, ...(parsed.content ?? {}) },
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    checkouts: Array.isArray(parsed.checkouts) ? parsed.checkouts : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    users: Array.isArray(parsed.users) ? parsed.users : [],
  };
}

function ensurePreviewAdmin(state: AppState) {
  if (state.users.some((user) => user.email === "admin@aura.test")) return false;
  state.users.push({
    id: "user_admin",
    name: "AURA Atelier",
    email: "admin@aura.test",
    phone: "",
    passwordHash: hashPassword(previewPassword()),
    createdAt: new Date().toISOString(),
  });
  return true;
}

async function readFileState() {
  const found: { mtime: number; state: AppState }[] = [];
  for (const file of [dataFile, tmpFile]) {
    try {
      const [raw, info] = await Promise.all([readFile(file, "utf8"), stat(file)]);
      found.push({ mtime: info.mtimeMs, state: hydrate(JSON.parse(raw) as Partial<AppState>) });
    } catch {
      continue;
    }
  }
  found.sort((left, right) => right.mtime - left.mtime);
  if (found[0]) {
    memoryState = structuredClone(found[0].state);
    return structuredClone(found[0].state);
  }
  if (memoryState) return structuredClone(memoryState);
  return freshState();
}

async function writeAtomic(file: string, body: string) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, body);
  await rename(temp, file);
}

async function writeFileState(state: AppState) {
  const body = JSON.stringify(state);
  for (const file of [dataFile, tmpFile]) {
    try {
      await writeAtomic(file, body);
      memoryState = structuredClone(state);
      return;
    } catch (error) {
      if (!isReadOnlyError(error)) console.error("Preview store could not be written.", error);
    }
  }
  memoryState = structuredClone(state);
}

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) output[key] = strip(entry);
    }
    return output;
  }
  return value;
}

async function firestore() {
  const { adminDb } = await import("@/lib/server/firebase-admin");
  return adminDb();
}

async function syncCollection(name: string, previous: { id: string }[], next: { id: string }[]) {
  const db = await firestore();
  const kept = new Set(next.map((item) => item.id));
  for (const item of next) {
    await db.collection(name).doc(item.id).set(strip(item) as { [key: string]: unknown });
  }
  for (const item of previous) {
    if (!kept.has(item.id)) await db.collection(name).doc(item.id).delete();
  }
}

async function seedLiveIfNeeded() {
  const db = await firestore();
  const meta = await db.collection("meta").doc("shop").get();
  if (meta.exists && meta.data()?.seeded === true) return;
  const seed = cloneSeed();
  await syncCollection("products", [], seed.products);
  await syncCollection("inventory", [], seed.inventory);
  for (const discount of seed.discounts) {
    await db.collection("discounts").doc(discount.code).set(discount);
  }
  await db.collection("content").doc("homepage").set(seed.content);
  await db.collection("meta").doc("shop").set({ seeded: true, seededAt: new Date().toISOString() });
}

async function liveRead(): Promise<AppState> {
  await seedLiveIfNeeded();
  const db = await firestore();
  const [products, inventory, discounts, content, orders, checkouts, messages, users] = await Promise.all([
    db.collection("products").get(),
    db.collection("inventory").get(),
    db.collection("discounts").get(),
    db.collection("content").doc("homepage").get(),
    db.collection("orders").get(),
    db.collection("checkouts").get(),
    db.collection("messages").get(),
    db.collection("users").get(),
  ]);
  const seed = cloneSeed();
  const storedProducts = products.docs.map((doc) => doc.data() as Product);
  const productRows = mergeProducts(storedProducts);
  const storedIds = new Set(products.docs.map((doc) => doc.id));
  const storedById = new Map(storedProducts.map((product) => [product.id, product]));
  for (const doc of products.docs) {
    const data = doc.data() as Product;
    if (data.id) storedIds.add(data.id);
  }
  const toWrite = seedProducts.filter((product) => {
    if (!storedIds.has(product.id)) return true;
    if (!SEED_SYNC_IDS.has(product.id)) return false;
    const stored = storedById.get(product.id);
    return JSON.stringify(strip(normalizeProduct(stored as Product))) !== JSON.stringify(strip(normalizeProduct(product)));
  });
  if (toWrite.length || storedIds.has("aura-zest-mystique")) {
    void Promise.all([
      ...toWrite.map((product) =>
        db
          .collection("products")
          .doc(product.id)
          .set(strip(normalizeProduct(product)) as { [key: string]: unknown })
          .catch((error) => {
            console.error(`Could not seed product ${product.id}.`, error);
          }),
      ),
      storedIds.has("aura-zest-mystique")
        ? db
            .collection("products")
            .doc("aura-zest-mystique")
            .delete()
            .catch((error) => {
              console.error("Could not remove Zest Mystique rename leftover.", error);
            })
        : Promise.resolve(),
    ]);
  }
  const storedDiscounts = discounts.docs.map((doc) => doc.data() as DiscountCode);
  const houseDiscounts = withHouseOffers(storedDiscounts);
  const storedAtelier = storedDiscounts.find((discount) => discount.code.trim().toUpperCase() === "ATELIER");
  const houseAtelier = houseDiscounts.find((discount) => discount.code === "ATELIER");
  if (
    houseAtelier &&
    (!storedAtelier ||
      storedAtelier.value !== houseAtelier.value ||
      storedAtelier.minSubtotal !== houseAtelier.minSubtotal ||
      storedAtelier.label !== houseAtelier.label ||
      storedAtelier.type !== houseAtelier.type ||
      storedAtelier.active !== houseAtelier.active)
  ) {
    void db
      .collection("discounts")
      .doc(houseAtelier.code)
      .set(houseAtelier)
      .catch((error) => {
        console.error("Could not refresh the ATELIER offer.", error);
      });
  }
  return {
    products: productRows.length ? productRows : seed.products.map(normalizeProduct),
    inventory: inventory.docs.map((doc) => doc.data() as InventoryItem),
    discounts: houseDiscounts,
    content: { ...seed.content, ...(content.data() as Partial<HomeContent> | undefined) },
    orders: orders.docs.map((doc) => doc.data() as Order),
    checkouts: checkouts.docs.map((doc) => doc.data() as CheckoutSession),
    messages: messages.docs.map((doc) => doc.data() as ContactMessage),
    users: users.docs.map((doc) => {
      const data = doc.data() as StoredUser;
      return { ...data, id: data.id || doc.id };
    }),
  };
}

async function liveWrite(previous: AppState, next: AppState) {
  const db = await firestore();
  await syncCollection("products", previous.products, next.products.map((product, position) => ({ ...product, position })));
  await syncCollection("inventory", previous.inventory, next.inventory);
  const previousDiscounts = previous.discounts.map((discount) => ({ ...discount, id: discount.code }));
  const nextDiscounts = next.discounts.map((discount) => ({ ...discount, id: discount.code }));
  await syncCollection("discounts", previousDiscounts, nextDiscounts);
  await db.collection("content").doc("homepage").set(next.content);
  await syncCollection("orders", previous.orders, next.orders);
  await syncCollection("checkouts", previous.checkouts, next.checkouts);
  await syncCollection("messages", previous.messages, next.messages);
  const users = next.users.map((user) => {
    const profile = { ...user };
    delete profile.passwordHash;
    return profile;
  });
  await syncCollection("users", previous.users, users);
}

export async function readState() {
  return enqueue(async () => {
    if (isLive()) return liveRead();
    const state = await readFileState();
    if (ensurePreviewAdmin(state)) await writeFileState(state);
    return state;
  });
}

export async function updateState(mutator: (state: AppState) => void | Promise<void>) {
  return enqueue(async () => {
    if (isLive()) {
      const current = await liveRead();
      const draft = structuredClone(current);
      await mutator(draft);
      await liveWrite(current, draft);
      return draft;
    }
    const state = await readFileState();
    ensurePreviewAdmin(state);
    await mutator(state);
    await writeFileState(state);
    return state;
  });
}

export async function resetCatalogue() {
  return updateState((state) => {
    const seed = cloneSeed();
    state.products = seed.products;
    state.inventory = seed.inventory;
    state.discounts = seed.discounts;
    state.content = seed.content;
  });
}
