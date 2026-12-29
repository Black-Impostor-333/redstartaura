import dictionaries from "@/lib/i18n/dictionaries.json";
import { UI_OVERRIDES } from "@/lib/i18n/overrides";
import type { LanguageCode } from "@/lib/i18n/languages";

const KEEP = [
  "AURA",
  "ZEST",
  "BLOOM",
  "STILL",
  "MYSTIQUE",
  "EXOMYST",
  "OCEAN MIST",
  "ZEST ICE",
  "ZEST COOL",
  "ZESTER",
  "MIDNIGHT",
  "YLANG MYSTIQUE",
  "HERBAL NOIR",
  "STILL FRESH",
  "STILL DARK",
  "STILL EXOCOOL",
  "LUXE",
  "Razorpay",
  "Delhivery",
  "REMEMBERED",
  "ATELIER",
  "Eau de Parfum",
  "Eau de parfum",
  "eaux de parfum",
  "UPI",
  "INR",
  "FAQ",
  "Eau de Parfum",
  "Classic Edition",
  "Enhanced Edition",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const TABLES = dictionaries as Record<string, Record<string, string>>;

function lookup(lang: LanguageCode, english: string) {
  if (lang === "en") return english;
  return UI_OVERRIDES[lang]?.[english] ?? TABLES[lang]?.[english] ?? "";
}

function translatePart(lang: LanguageCode, english: string) {
  const trimmed = english.trim();
  if (!trimmed) return english;
  if (KEEP.includes(trimmed) || KEEP.includes(trimmed.toUpperCase())) return english;
  const exact = lookup(lang, trimmed);
  if (exact) return english.replace(trimmed, exact);
  return english;
}

export function translateText(lang: LanguageCode, value: string) {
  if (lang === "en") return value;
  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  const core = value.trim().replace(/\s+/g, " ");
  if (!core) return value;
  if (!/[A-Za-z]/.test(core)) return value;
  if (/^[\d₹$.,\s:+-]+$/.test(core)) return value;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(core)) return value;
  if (/^AURA[-A-Z0-9]*$/.test(core)) return value;
  if (KEEP.includes(core)) return value;

  const exact = lookup(lang, core);
  if (exact) return `${leading}${exact}${trailing}`;

  const patterns: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
    [/^(Mild|Strong) · (.+)$/, (match) => `${lookup(lang, match[1]) || match[1]} · ${match[2].split(", ").map((taste) => lookup(lang, taste) || taste).join(", ")}`],
    [/^Bag · (\d+) bottles?$/, (match) => `${lookup(lang, "Bag") || "Bag"} · ${match[1]} ${lookup(lang, Number(match[1]) === 1 ? "bottle" : "bottles") || (Number(match[1]) === 1 ? "bottle" : "bottles")}`],
    [/^Bag (\d+)$/, (match) => `${lookup(lang, "Bag") || "Bag"} ${match[1]}`],
    [/^Only (\d+) left\.$/, (match) => `${lookup(lang, "Only") || "Only"} ${match[1]} ${lookup(lang, "left.") || "left."}`],
    [/^(\d+) in the atelier$/, (match) => `${match[1]} ${lookup(lang, "in the atelier") || "in the atelier"}`],
    [/^Save ₹(\d+)$/, (match) => `${lookup(lang, "Save") || "Save"} ₹${match[1]}`],
    [/^Quantity for (.+)$/, (match) => `${lookup(lang, "Quantity for") || "Quantity for"} ${match[1]}`],
    [/^about (\d+) days? · (.+)$/, (match) => `${lookup(lang, "about") || "about"} ${match[1]} ${lookup(lang, match[1] === "1" ? "day" : "days") || (match[1] === "1" ? "day" : "days")} · ${match[2]}`],
    [/^About (\d+) days? after dispatch$/, (match) => `${lookup(lang, "About") || "About"} ${match[1]} ${lookup(lang, match[1] === "1" ? "day after dispatch" : "days after dispatch") || (match[1] === "1" ? "day after dispatch" : "days after dispatch")}`],
    [/^Code ([A-Z]+): (.+)$/, (match) => `${lookup(lang, "Code") || "Code"} ${match[1]}: ${translateText(lang, match[2])}`],
    [/^Add (₹[\d,]+) more for ([A-Z]+): (.+)\.$/, (match) => `${lookup(lang, "Add") || "Add"} ${match[1]} ${lookup(lang, "more for") || "more for"} ${match[2]}: ${translateText(lang, match[3])}.`],
    [/^([A-Z]+) is ready at checkout: (.+)\.$/, (match) => `${match[1]} ${lookup(lang, "is ready at checkout:") || "is ready at checkout:"} ${translateText(lang, match[2])}.`],
    [/^Save ₹(\d+) tonight, (.+), through (.+)\.$/, (match) => `${lookup(lang, "Save") || "Save"} ₹${match[1]} ${lookup(lang, "tonight,") || "tonight,"} ${translateText(lang, match[2])}, ${lookup(lang, "India time, through") || "through"} ${match[3]}.`],
  ];
  for (const [pattern, render] of patterns) {
    const match = core.match(pattern);
    if (match) return `${leading}${render(match)}${trailing}`;
  }

  if (core.includes(" · ")) {
    const parts = core.split(" · ").map((part) => translatePart(lang, part).trim() || part);
    if (parts.some((part, index) => part !== core.split(" · ")[index])) {
      return `${leading}${parts.join(" · ")}${trailing}`;
    }
  }

  if (core.includes(", ")) {
    const parts = core.split(", ");
    const translated = parts.map((part) => {
      const hit = lookup(lang, part);
      return hit || part;
    });
    if (translated.some((part, index) => part !== parts[index])) {
      return `${leading}${translated.join(", ")}${trailing}`;
    }
  }

  return value;
}

export function dictionaryCoverage() {
  return Object.fromEntries(Object.entries(TABLES).map(([lang, table]) => [lang, Object.keys(table).length]));
}
