"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useLanguage } from "@/components/language-provider";
import { languageMeta } from "@/lib/i18n/languages";
import { translateText } from "@/lib/i18n/translate";

const originals = new WeakMap<Text, string>();
const translated = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE"]);
const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;

function skipNode(node: Node) {
  const element = node instanceof Element ? node : node.parentElement;
  if (!element) return true;
  if (element.closest("[data-no-translate='true']")) return true;
  if (SKIP_TAGS.has(element.tagName)) return true;
  if (element.closest("input, textarea")) return true;
  return false;
}

function translateTree(root: ParentNode, lang: ReturnType<typeof useLanguage>["lang"], restore: boolean) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    if (skipNode(node)) continue;
    const current = node.nodeValue ?? "";
    if (!current.trim()) continue;
    const previousOriginal = originals.get(node);
    const previousTranslated = translated.get(node);
    const english = current === previousTranslated && previousOriginal ? previousOriginal : current;
    originals.set(node, english);
    if (restore || lang === "en") {
      if (node.nodeValue !== english) node.nodeValue = english;
      translated.set(node, english);
      continue;
    }
    const next = translateText(lang, english);
    translated.set(node, next);
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  const elements = root instanceof Element ? [root, ...root.querySelectorAll("*")] : [...(root as Document).querySelectorAll("*")];
  for (const element of elements) {
    if (!(element instanceof Element) || skipNode(element)) continue;
    const stored = attrOriginals.get(element) ?? {};
    for (const attr of ATTRS) {
      const current = element.getAttribute(attr);
      if (!current) continue;
      const english = stored[attr] && current === translateText(lang, stored[attr]) ? stored[attr] : current === stored[attr] ? stored[attr] : current;
      stored[attr] = english;
      const next = restore || lang === "en" ? english : translateText(lang, english);
      if (element.getAttribute(attr) !== next) element.setAttribute(attr, next);
    }
    attrOriginals.set(element, stored);
  }
}

export function PageTranslator() {
  const { lang } = useLanguage();
  const path = usePathname();

  useEffect(() => {
    const admin = path.startsWith("/admin");
    const meta = languageMeta(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    document.documentElement.dataset.lang = lang;
    let applying = false;
    const apply = () => {
      if (applying) return;
      applying = true;
      translateTree(document.body, lang, admin);
      applying = false;
    };
    let observer: MutationObserver | null = null;
    const start = () => {
      apply();
      observer = new MutationObserver(() => apply());
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    };
    // Wait until the first load has hydrated, including Suspense boundaries such as checkout.
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      observer?.disconnect();
    };
  }, [lang, path]);

  return null;
}
