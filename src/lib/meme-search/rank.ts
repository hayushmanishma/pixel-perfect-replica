// Pure search logic shared by every provider: query expansion, de-duplication and ranking.

export type MemeType = "image" | "cutout" | "gif";
export type SearchFilterName = "all" | "images" | "cutouts" | "hebrew" | "reactions";

export interface MemeAssetData {
  id: string;
  title: string;
  type: MemeType;
  imageUrl: string;
  thumbUrl: string;
  downloadUrl: string;
  width: number;
  height: number;
  sourceName: string;
  sourceUrl: string;
  licenseOrAttribution: string;
  creator: string | null;
  lang: "en" | "he";
  tags: string[];
}

const HEBREW = /[\u0590-\u05FF]/;

export function isHebrew(text: string): boolean {
  return HEBREW.test(text);
}

// Everyday Hebrew and slang mapped to the English words open catalogs are tagged with.
const HEBREW_TERMS: Record<string, string> = {
  חתול: "cat",
  חתולים: "cats",
  כלב: "dog",
  כלבים: "dogs",
  מצחיק: "funny",
  חחח: "laughing",
  חחחח: "laughing",
  צוחק: "laughing",
  בוכה: "crying",
  עצוב: "sad",
  שמח: "happy",
  כועס: "angry",
  עצבני: "angry",
  מופתע: "surprised",
  הלם: "shocked",
  בהלם: "shocked",
  אהבה: "love",
  לב: "heart",
  אחי: "bro",
  וואלה: "wow",
  וואו: "wow",
  סבבה: "thumbs up",
  אחלה: "great",
  יאללה: "lets go",
  מה: "confused",
  למה: "why",
  לא: "no",
  כן: "yes",
  די: "stop",
  כסף: "money",
  עייף: "tired",
  ישן: "sleeping",
  קפה: "coffee",
  אוכל: "food",
  פיצה: "pizza",
  תודה: "thank you",
  בבקשה: "please",
  מזל: "congratulations",
  חגיגה: "party",
  מסיבה: "party",
  עבודה: "work",
  בוס: "boss",
  מבחן: "exam",
  תינוק: "baby",
  ילד: "kid",
  קוף: "monkey",
  צפרדע: "frog",
  אש: "fire",
  מלך: "king",
  מלכה: "queen",
  חמוד: "cute",
  מפחיד: "scary",
  מביך: "awkward",
  מם: "meme",
  ממים: "meme",
  תגובה: "reaction",
  פרצוף: "face",
};

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

/** The query as typed, plus an English version for catalogs that are tagged in English. */
export function expandQuery(query: string): { original: string; english: string; lang: "en" | "he" } {
  const original = query.trim().replace(/\s+/g, " ");
  if (!isHebrew(original)) return { original, english: original, lang: "en" };
  const translated = tokenize(original)
    .map((token) => HEBREW_TERMS[token] ?? (isHebrew(token) ? "" : token))
    .filter((token) => token.length > 0);
  return { original, english: translated.join(" "), lang: "he" };
}

function urlKey(url: string): string {
  return url
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[?#].*$/, "");
}

/**
 * Drops repeats of the same picture. Exact matches by address, then by title and size.
 * Perceptual hashing needs the decoded pixels, so it belongs to an indexing worker, not to a live search.
 */
export function dedupe<T extends MemeAssetData>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const keys = [`u:${urlKey(item.imageUrl)}`];
    const title = tokenize(item.title).join(" ");
    if (title.length > 3 && item.width > 0 && item.height > 0) keys.push(`t:${title}:${item.width}x${item.height}`);
    if (keys.some((key) => seen.has(key))) continue;
    for (const key of keys) seen.add(key);
    out.push(item);
  }
  return out;
}

const TYPE_WEIGHT: Record<MemeType, number> = { image: 100, cutout: 60, gif: 30 };

function crispness(item: MemeAssetData): number {
  const short = Math.min(item.width, item.height);
  if (short <= 0) return 5;
  if (short >= 600) return 20;
  if (short >= 400) return 12;
  if (short >= 250) return 5;
  return 0;
}

function relevance(item: MemeAssetData, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const haystack = `${item.title} ${item.tags.join(" ")}`.toLowerCase();
  const hits = tokens.filter((token) => haystack.includes(token)).length;
  return (hits / tokens.length) * 40;
}

export function score(item: MemeAssetData, query: string): number {
  return TYPE_WEIGHT[item.type] + crispness(item) + relevance(item, tokenize(query));
}

/** Crisp static pictures first, then cutouts, then GIFs; the closest match leads inside each kind. */
export function rank<T extends MemeAssetData>(items: T[], query: string): T[] {
  return items
    .map((item, index) => ({ item, index, value: score(item, query) }))
    .sort((a, b) => b.value - a.value || a.index - b.index)
    .map((entry) => entry.item);
}

const BLOCKED_WORDS = ["nsfw", "nude", "nudity", "porn", "sex", "erotic", "penis", "vagina", "naked", "gore", "swastika"];

export function isSafe(item: MemeAssetData): boolean {
  const text = `${item.title} ${item.tags.join(" ")}`.toLowerCase();
  return !BLOCKED_WORDS.some((word) => text.includes(word));
}

export function applyFilter<T extends MemeAssetData>(items: T[], filter: SearchFilterName): T[] {
  if (filter === "images") return items.filter((item) => item.type === "image");
  if (filter === "cutouts") return items.filter((item) => item.type === "cutout");
  if (filter === "hebrew") return items.filter((item) => item.lang === "he");
  return items;
}
