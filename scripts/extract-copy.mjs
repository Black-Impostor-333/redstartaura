import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", ".git", "scripts"].includes(entry.name)) continue;
      walk(full);
    } else if (/\.(tsx|ts)$/.test(entry.name) && !full.includes(`${path.sep}admin`)) {
      files.push(full);
    }
  }
}

walk(path.join(root, "app"));
walk(path.join(root, "components"));
walk(path.join(root, "lib"));

const skipFile = (file) =>
  file.includes(`${path.sep}admin`) ||
  file.includes(`${path.sep}server${path.sep}`) ||
  file.endsWith("firebase-client.ts") ||
  file.endsWith("firebase-admin.ts") ||
  file.endsWith("meta-pixel.ts") ||
  file.endsWith("meta-pixel.tsx");

const strings = new Set();

function keep(value) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length < 2) return false;
  if (!/[A-Za-z]/.test(text)) return false;
  if (/^https?:/.test(text) || text.startsWith("/") || text.startsWith("@/")) return false;
  if (/^[a-z0-9_.:-]+$/.test(text) && !text.includes(" ")) return false;
  if (/^[A-Z0-9_]+$/.test(text) && text.length < 12 && !["FAQ", "UPI", "INR", "AWB"].includes(text)) return false;
  if (text.includes("className") || text.includes("px-") || text.includes("text-[")) return false;
  if (/[{}=;]/.test(text) && !text.includes(" ")) return false;
  return true;
}

for (const file of files) {
  if (skipFile(file)) continue;
  const source = fs.readFileSync(file, "utf8");
  const regex = /(["'`])((?:\\.|(?!\1)[\s\S])*?)\1/g;
  let match;
  while ((match = regex.exec(source))) {
    const raw = match[2].replace(/\\n/g, " ").replace(/\\'/g, "'").replace(/\\"/g, '"');
    if (raw.includes("${")) {
      const parts = raw.split(/\$\{[^}]+\}/g);
      for (const part of parts) if (keep(part)) strings.add(part.replace(/\s+/g, " ").trim());
      continue;
    }
    if (keep(raw)) strings.add(raw.replace(/\s+/g, " ").trim());
  }
  const jsx = source.matchAll(/>([^<>{}][^<>]*)</g);
  for (const item of jsx) {
    if (keep(item[1])) strings.add(item[1].replace(/\s+/g, " ").trim());
  }
}

const list = [...strings].sort((a, b) => a.localeCompare(b));
fs.writeFileSync(path.join(root, "scripts/extracted-copy.json"), JSON.stringify(list, null, 2));
console.log(`Extracted ${list.length} strings`);
