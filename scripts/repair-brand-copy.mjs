import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const langs = ["hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "ur"];
const brands = [
  "OCEAN MIST ENHANCED",
  "Ocean Mist Enhanced",
  "OCEAN MIST",
  "Ocean Mist",
  "ZEST ENHANCED",
  "Zest Enhanced",
  "STILL EXOCOOL",
  "Still Exocool",
  "YLANG MYSTIQUE",
  "Ylang Mystique",
  "HERBAL NOIR",
  "Herbal Noir",
  "ZEST COOL",
  "Zest Cool",
  "ZEST ICE",
  "Zest Ice",
  "STILL FRESH",
  "Still Fresh",
  "STILL DARK",
  "Still Dark",
  "CLASSIC EDITION",
  "Classic Edition",
  "ENHANCED EDITION",
  "Enhanced Edition",
  "REMEMBERED",
  "ATELIER",
  "Razorpay",
  "Delhivery",
  "MYSTIQUE",
  "Mystique",
  "EXOMYST",
  "Exomyst",
  "MIDNIGHT",
  "Midnight",
  "ZESTER",
  "Zester",
  "BLOOM",
  "Bloom",
  "STILL",
  "Still",
  "ZEST",
  "Zest",
  "LUXE",
  "Luxe",
  "AURA",
];

function protect(text) {
  let next = text;
  const held = [];
  for (const brand of brands) {
    const pattern = new RegExp(`\\b${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function translate(text, lang) {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
    encodeURIComponent(lang) +
    "&dt=t&q=" +
    encodeURIComponent(text);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetch(url);
    if (response.status === 429) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data[0].map((part) => part[0] || "").join("");
  }
  throw new Error("Rate limited");
}

const dictionaries = JSON.parse(fs.readFileSync(path.join(root, "lib/i18n/dictionaries.json"), "utf8"));
const keys = Object.keys(dictionaries.hi).filter((english) => brands.some((brand) => english.includes(brand)));
console.log(`Repairing ${keys.length} brand-bearing strings`);

for (const lang of langs) {
  for (const english of keys) {
    const { text, held } = protect(english);
    dictionaries[lang][english] = restore(await translate(text, lang), held).replace(/\s+/g, " ").trim() || english;
    await sleep(80);
  }
  fs.writeFileSync(path.join(root, "lib/i18n/dictionaries.json"), JSON.stringify(dictionaries));
  console.log(lang, "repaired");
}
