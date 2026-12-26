import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const langs = ["ml", "pa", "ur"];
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
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data[0].map((part) => part[0] || "").join("");
  }
  throw new Error("Rate limited");
}

const source = JSON.parse(fs.readFileSync(path.join(root, "scripts/source-copy.json"), "utf8")).filter((item) => !junk.has(item));
const dictionaries = JSON.parse(fs.readFileSync(path.join(root, "lib/i18n/dictionaries.json"), "utf8"));

for (const lang of langs) {
  dictionaries[lang] ??= {};
  const missing = source.filter((english) => !dictionaries[lang][english]);
  console.log(`Translating ${missing.length} strings to ${lang}`);
  for (const english of missing) {
    const { text, held } = protect(english);
    const translated = restore(await translate(text, lang), held).replace(/\s+/g, " ").trim();
    dictionaries[lang][english] = translated || english;
    if (Object.keys(dictionaries[lang]).length % 40 === 0) {
      fs.writeFileSync(path.join(root, "lib/i18n/dictionaries.json"), JSON.stringify(dictionaries));
      console.log(lang, Object.keys(dictionaries[lang]).length);
    }
    await sleep(120);
  }
  fs.writeFileSync(path.join(root, "lib/i18n/dictionaries.json"), JSON.stringify(dictionaries));
}

console.log("Finished remaining languages");
