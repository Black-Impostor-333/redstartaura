import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const langs = ["hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "ur"];
const junk = new Set([
  "comingSoon",
  "currentColor",
  "en_IN",
  "en-GB",
  "en-IN",
  "fullName",
  "orderId",
  "premiumBottle",
  "productId",
  "safetyChecked",
  "sizeId",
  ", through",
]);

const brands = [
  "OCEAN MIST ENHANCED",
  "OCEAN MIST, ENHANCED EDITION",
  "OCEAN MIST · ENHANCED",
  "OCEAN MIST",
  "ZEST ENHANCED",
  "ZEST, ENHANCED EDITION",
  "ZEST · ENHANCED",
  "ZEST · CLASSIC",
  "BLOOM · CLASSIC",
  "STILL · CLASSIC",
  "STILL EXOCOOL",
  "STILL FRESH",
  "STILL DARK",
  "ZEST COOL",
  "ZEST ICE",
  "YLANG MYSTIQUE",
  "HERBAL NOIR",
  "CLASSIC EDITION",
  "ENHANCED EDITION",
  "Classic Edition",
  "Enhanced Edition",
  "Gurukul The School",
  "Meta Pixel",
  "REMEMBERED",
  "ATELIER",
  "Razorpay",
  "Delhivery",
  "Firebase",
  "MYSTIQUE",
  "EXOMYST",
  "MIDNIGHT",
  "ZESTER",
  "BLOOM",
  "STILL",
  "ZEST",
  "LUXE",
  "AURA",
  "Ocean Mist",
  "Mystique",
  "Exomyst",
  "Midnight",
  "Zester",
  "Bloom",
  "Still",
  "Zest",
  "Luxe",
  "UPI",
  "INR",
  "AWB",
  "FAQ",
];

function protect(text) {
  let next = text;
  const held = [];
  for (const brand of brands) {
    const pattern = new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    next = next.replace(pattern, () => {
      const token = `[[${held.length}]]`;
      held.push(brand);
      return token;
    });
  }
  return { text: next, held };
}

function restore(text, held) {
  return text.replace(/\[\[(\d+)\]\]/g, (_, index) => held[Number(index)] ?? "");
}

async function translate(text, lang) {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
    encodeURIComponent(lang) +
    "&dt=t&q=" +
    encodeURIComponent(text);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      return data[0].map((part) => part[0] || "").join("");
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  return text;
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

const source = JSON.parse(fs.readFileSync(path.join(root, "scripts/source-copy.json"), "utf8")).filter((item) => !junk.has(item));
const dictionaries = {};

for (const lang of langs) {
  console.log(`Translating ${source.length} strings to ${lang}`);
  const entries = await mapPool(source, 6, async (english) => {
    const { text, held } = protect(english);
    const translated = restore(await translate(text, lang), held).replace(/\s+/g, " ").trim();
    return [english, translated || english];
  });
  dictionaries[lang] = Object.fromEntries(entries);
  fs.writeFileSync(path.join(root, "lib/i18n/dictionaries.json"), JSON.stringify(dictionaries));
}

console.log("Wrote lib/i18n/dictionaries.json");
