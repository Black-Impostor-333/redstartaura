import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const langs = ["hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "ur"];
const extra = [
  "Special bottle prices every evening, 7 to 10 pm India time, through 10 January 2027 — when you are home, relaxed, and ready to wear a scent.",
  "Evening prices, 7 to 10 pm, through 10 January 2027. Save up to ₹30 a bottle after office hours.",
  "Classic range: Bloom, Zest, and Still. Also listed: Mystique, Exomyst, and Ocean Mist. Midnight, Zest Cool, Zester, Still Exocool, Zest Ice, Ylang Mystique, Herbal Noir, Zest Enhanced, and Ocean Mist Enhanced are coming soon.",
  "Evening prices 7 to 10 pm India time, through 10 January 2027.",
  "Evening prices on until 10 pm, 7 to 10 pm India time, through 10 January 2027.",
  "Zest save ₹20, Still save ₹10, Mystique and Exomyst save ₹20, Ocean Mist save ₹30.",
  "bottle",
  "bottles",
  "more for",
  "Bag ·",
  "BE REMEMBERED.",
  "10 ml · Eau de Parfum",
  "Add a match to the bag in one tap.",
  "Opening the scent questions…",
  "Before the bottles",
  "What kind of perfume do you like?",
  "Two short answers. Then the house shows the bottles that fit, instead of every option at once.",
  "Strength",
  "Mild",
  "Strong",
  "Mild, or strong.",
  "Worn close. Soft, fresh, or quiet.",
  "Present from the first spray. A longer trail.",
  "Taste in scent",
  "Choose one or more. These follow the families already on the AURA bottles.",
  "Fresh & citrus",
  "Floral & sweet",
  "Woody & exotic",
  "Aquatic & cool",
  "Mysterious",
  "Bergamot, lemon zest, green tea, herbs.",
  "Rose, peony, jasmine, creamy florals.",
  "Sandalwood, cardamom, amber, spice.",
  "Sea breeze, mint, cool air.",
  "Incense, night woods, a deeper trail.",
  "Show matching perfumes",
  "Keep current answers",
  "Showing bottles for",
  "Change scent answers",
  "No bottle matches both answers exactly. These are the closest from the house.",
  "These bottles match the scent answers above.",
  "After purchase",
  "Rate the perfumes you bought",
  "Optional. The order is already placed. Stars can land on tenths, such as 4, 4.1, 4.2, 4.5, or 5.",
  "Tap a star, then a tenth such as 4.1, 4.2, or 4.5",
  "Feedback",
  "Optional. How the scent wore.",
  "Recommendations",
  "Optional. What the house should try next.",
  "Saving",
  "Save rating and feedback",
  "Skip for now",
  "Thank you. Your rating and notes are saved with this order.",
  "The rating could not be saved.",
  "We could not find a paid order with those details.",
  "Add a rating, a note, or a recommendation, or skip for now.",
];

const brands = [
  "OCEAN MIST",
  "CLASSIC EDITION",
  "Classic Edition",
  "REMEMBERED",
  "ATELIER",
  "Razorpay",
  "Delhivery",
  "MYSTIQUE",
  "EXOMYST",
  "MIDNIGHT",
  "ZESTER",
  "BLOOM",
  "STILL",
  "ZEST",
  "AURA",
  "Bloom",
  "Still",
  "Zest",
  "Mystique",
  "Exomyst",
  "Ocean Mist",
  "UPI",
  "INR",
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

for (const lang of langs) {
  dictionaries[lang] ??= {};
  for (const english of extra) {
    if (dictionaries[lang][english]) continue;
    const { text, held } = protect(english);
    dictionaries[lang][english] = restore(await translate(text, lang), held).replace(/\s+/g, " ").trim() || english;
    await sleep(120);
  }
  console.log(lang, "updated");
}

fs.writeFileSync(path.join(root, "lib/i18n/dictionaries.json"), JSON.stringify(dictionaries));
console.log("Merged missing copy");
