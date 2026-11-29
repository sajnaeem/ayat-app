import versesJson from '@/data/verses.json';
import surahsJson from '@/data/surahs.json';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export type LangId = 'en' | 'ur' | 'bn' | 'id' | 'tr' | 'fr' | 'es';
export type MoodId =
  | 'anxious' | 'grateful' | 'grieving' | 'forgiveness' | 'strength' | 'guidance'
  | 'lonely' | 'money' | 'angry' | 'temptation' | 'unwell'
  | 'marriage' | 'divorce' | 'family' | 'conflict' | 'parenting'
  | 'newmuslim';

export type Verse = {
  k: string; // "94:5-6"
  s: number;
  a: number;
  name: string;
  ar_name: string;
  meaning: string;
  ar: [string, number][]; // [text, ayah number]
  tl: string[];
  /** Curated ayat carry all 7 translations; ladder passages carry none and read from the loaded surah. */
  tr: Partial<Record<LangId, string[]>>;
  note: string;
  tags: MoodId[];
  /** True for passages and surahs added by the attention ladder. */
  gen?: boolean;
  /** Last ayah number in the card. */
  b: number;
};

export const VERSES = (versesJson as unknown as Omit<Verse, 'b'>[]).map((v) => ({ ...v, b: v.ar[v.ar.length - 1][1] })) as Verse[];

/**
 * Ayat a reviewer approved for For you (ayah_picks, suggested by Claude and checked in the app: src/lib/picks.ts).
 * They join the hand-picked ayat in every round of the feed. Any that overlap a hand-picked card are left out.
 */
let PICKS: Verse[] = [];
export function setPicks(list: Verse[]) {
  const taken = new Set(VERSES.map((v) => `${v.s}:${v.a}`));
  PICKS = list.filter((p) => !taken.has(`${p.s}:${p.a}`));
}
export const pickCount = () => PICKS.length;

/** [transliterated name, Arabic name, English meaning, ayah count] for each of the 114 surahs. */
/** Each surah: [name, Arabic name, meaning, number of ayat, where it was revealed (standard Mushaf classification)]. */
export const SURAHS = surahsJson as [string, string, string, number, 'makkah' | 'madinah'][];

/** "Revealed in Makkah" / "Revealed in Madinah" for a surah. */
export const revealedIn = (s: number) => (SURAHS[s - 1]?.[4] === 'madinah' ? 'Madinah' : 'Makkah');

/** `by`: the translation readers normally see (Quran Foundation). `bundledBy`: the one in the app's own files and the
 *  offline fallback, when it differs (Bengali: QF has Taisirul Quran, the quran-json dataset has Muhiuddin Khan). */
export const LANGS: { id: LangId; name: string; native: string; by: string; bundledBy?: string }[] = [
  { id: 'en', name: 'English', native: '', by: 'Saheeh International' },
  { id: 'ur', name: 'Urdu', native: 'اردو', by: "Abul A'la Maududi" },
  { id: 'bn', name: 'Bengali', native: 'বাংলা', by: 'Taisirul Quran', bundledBy: 'Muhiuddin Khan' },
  { id: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', by: 'Indonesian Ministry of Religious Affairs' },
  { id: 'tr', name: 'Turkish', native: 'Türkçe', by: 'Diyanet İşleri' },
  { id: 'fr', name: 'French', native: 'Français', by: 'Muhammad Hamidullah' },
  { id: 'es', name: 'Spanish', native: 'Español', by: 'Muhammad Isa García' },
];

/**
 * "What's on your heart today?" Feelings first, then life moments.
 * `when` is the line shown on matching cards. `help` adds a gentle pointer to real-world support.
 */
export const MOODS: { id: MoodId; label: string; sub: string; when: string; group: 'feeling' | 'life'; help?: boolean }[] = [
  { id: 'anxious', label: 'Anxious or overwhelmed', sub: 'For a racing mind and a heavy chest', when: "For when you're anxious or overwhelmed", group: 'feeling' },
  { id: 'grateful', label: 'Grateful', sub: "For counting what you've been given", when: "For when you're grateful", group: 'feeling' },
  { id: 'grieving', label: 'Grieving or low', sub: "For when you've lost someone, or something", when: "For when you're grieving or low", group: 'feeling', help: true },
  { id: 'lonely', label: 'Lonely', sub: "For quiet nights when it feels like no one's there", when: 'For when you feel alone', group: 'feeling', help: true },
  { id: 'money', label: 'Money worries', sub: 'For when the bills are bigger than the balance', when: 'For when money is worrying you', group: 'feeling' },
  { id: 'angry', label: 'Angry or frustrated', sub: 'For when your temper is close to the surface', when: "For when you're angry or frustrated", group: 'feeling' },
  { id: 'temptation', label: 'Struggling with temptation', sub: 'For when you keep going back to what you left', when: 'For when temptation is strong', group: 'feeling' },
  { id: 'unwell', label: 'Unwell', sub: 'For hospital waits and sleepless nights', when: "For when you're unwell", group: 'feeling' },
  { id: 'forgiveness', label: 'Seeking forgiveness', sub: 'For when you want to start again', when: 'For when you seek forgiveness', group: 'feeling' },
  { id: 'strength', label: 'Need strength', sub: "For when you're running on empty", when: 'For when you need strength', group: 'feeling' },
  { id: 'guidance', label: 'Seeking guidance', sub: "For a decision you can't make alone", when: 'For when you seek guidance', group: 'feeling' },
  { id: 'newmuslim', label: 'New to Islam', sub: 'For your first steps, or if you’re simply curious', when: 'For your first steps into Islam', group: 'life' },
  { id: 'marriage', label: 'Marriage', sub: 'For finding someone, and keeping the love alive', when: 'For marriage', group: 'life' },
  { id: 'divorce', label: 'Divorce or separation', sub: 'For when a marriage is ending', when: 'For divorce and separation', group: 'life', help: true },
  { id: 'family', label: 'Family', sub: 'For parents, siblings and everyone in between', when: 'For family', group: 'life' },
  { id: 'conflict', label: 'Conflict', sub: 'For mending things with someone', when: 'For conflict with others', group: 'life', help: true },
  { id: 'parenting', label: 'Parenting', sub: 'For raising children who love their deen', when: 'For parents', group: 'life' },
];

/** UK support shown under the moods marked `help`. Checked October 2026. */
export const SUPPORT = [
  { name: 'Samaritans', detail: 'Anything at all, 24 hours a day', phone: '116 123' },
  { name: 'Muslim Youth Helpline', detail: 'Faith-sensitive support, 4pm to 10pm daily', phone: '0808 808 2008' },
  { name: "Muslim Women's Network Helpline", detail: 'Faith- and culturally-sensitive support for women', phone: '0800 999 5786' },
  { name: 'National Domestic Abuse Helpline', detail: 'If you are not safe at home, 24 hours a day', phone: '0808 2000 247' },
];

/** The opening order for a brand-new user with no mood picked. */
const BASE = ['94:5-6', '2:255', '13:28', '39:53', '2:186', '112:1-4', '65:2-3', '93:3-5', '2:286', '20:25-28', '3:139', '2:152', '55:13', '14:7', '21:87', '17:23-24', '2:153', '49:13', '3:8', '103:1-3', '25:63', '2:201', '40:60', '3:185'];

/** The first three ayat for someone new to Islam on their first visit (from the ayat already chosen for that mood; needs a scholar's check). */
const NEW_FIRST = ['94:5-6', '2:186', '39:53'];

/** Different every time the app opens, so the feed (and each mood) comes in a fresh order each visit. */
const SESSION = Math.floor(Math.random() * 1_000_000_007);

function seeded(seed: number) {
  let x = seed % 2147483647;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

/**
 * One round of the feed, shuffled freshly each visit with mood-matched ayat first.
 * Only someone who has never read anything (and picked no mood) starts with the BASE opening sequence.
 */
export function feedRound(round: number, mood: MoodId | null, liked: string[], fresh = false): Verse[] {
  const affinity: Record<string, number> = {};
  const pool = PICKS.length ? [...VERSES, ...PICKS] : VERSES;
  for (const k of liked) pool.find((v) => v.k === k)?.tags.forEach((t) => (affinity[t] = (affinity[t] || 0) + 1));
  const r = seeded(SESSION + round * 7919);
  const plain = fresh && round === 0 && !mood && liked.length === 0;
  const welcome = fresh && round === 0 && mood === 'newmuslim';
  return pool.map((v) => {
    let score = r() * 0.9;
    if (mood && v.tags.includes(mood)) score += 4;
    score += Math.min(2, v.tags.reduce((a, t) => a + (affinity[t] || 0), 0) * 0.35);
    // A new user with no mood sees the opening sequence first, then everything else.
    if (plain) score = BASE.includes(v.k) ? 1000 - BASE.indexOf(v.k) : score;
    // Someone new to Islam who has read nothing yet opens on ease, nearness and mercy (Saj, 29 Nov 2026), then the rest in any order.
    if (welcome && NEW_FIRST.includes(v.k)) score = 1000 - NEW_FIRST.indexOf(v.k);
    return { v, score };
  })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.v);
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);

/** Tanzil's transliteration, tidied: sun-letter doubling shown with a hyphen, AA shown as ʿ (the letter ʿayn). */
export function cleanTransliteration(s: string): string {
  return s.replace(/al(th|sh|dh|[tdrzsnlTDSZ])\1/g, (_m, g) => `a${g}-${g}`).replace(/AA/g, 'ʿ');
}

export type ChapterAyah = { n: number; ar: string; tl: string; tr: string };
const chapterCache = new Map<string, Promise<ChapterAyah[]>>();
const chapterReady = new Map<string, ChapterAyah[]>();

/** A surah that has already loaded, or null. */
export function loadedChapter(s: number, lang: LangId): ChapterAyah[] | null {
  return chapterReady.get(`${lang}:${s}`) ?? null;
}

const chapterBy = new Map<string, string>();

/** Who the translation in a loaded surah is by (it can differ slightly by source). */
export function chapterTranslator(s: number, lang: LangId): string {
  return chapterBy.get(`${lang}:${s}`) ?? LANGS.find((l) => l.id === lang)?.by ?? '';
}

/** Quran Foundation API, through our Supabase function "qf" (the secret stays on the server). */
async function fromQuranFoundation(s: number, lang: LangId): Promise<{ by: string; list: ChapterAyah[] }> {
  if (!supabase) throw new Error('offline');
  const { data, error } = await supabase.functions.invoke('qf', { body: { s, lang } });
  if (error) throw error;
  const ayat = (data?.ayat ?? []) as ChapterAyah[];
  // Only trust a complete surah.
  if (ayat.length !== SURAHS[s - 1][3] || ayat.some((a) => !a.ar)) throw new Error('incomplete');
  return { by: data.by, list: ayat.map((a) => ({ ...a, tl: cleanTransliteration(a.tl) })) };
}

/** Fallback: the open quran-json dataset on jsDelivr. */
async function fromDataset(s: number, lang: LangId): Promise<{ by: string; list: ChapterAyah[] }> {
  const r = await fetch(`https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/${lang}/${s}.json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d: { verses: { id: number; text: string; translation: string; transliteration: string }[] } = await r.json();
  return {
    by: (() => {
      const l = LANGS.find((x) => x.id === lang);
      return l?.bundledBy ?? l?.by ?? '';
    })(),
    list: d.verses.map((v) => ({ n: v.id, ar: v.text, tl: cleanTransliteration(v.transliteration), tr: v.translation })),
  };
}

/**
 * Loads a whole surah (Arabic, transliteration, translation) in one language.
 * Quran Foundation API first (licensed text); if that isn't reachable, the open dataset, so reading never breaks.
 */
/* Offline: surahs that have loaded are kept on the phone for up to 7 days (the Quran Foundation's limit),
   newest 16 only, so reading carries on without a connection. */
const CACHE_MS = 7 * 24 * 3600 * 1000;
const CACHE_MAX = 16;
const CACHE_INDEX = 'munib.chapters';
type Cached = { t: number; by: string; list: ChapterAyah[] };

// Saves run one after another so the index never loses an entry.
let saving: Promise<void> = Promise.resolve();
function saveOffline(key: string, by: string, list: ChapterAyah[]) {
  saving = saving.then(() => writeOffline(key, by, list));
}
async function writeOffline(key: string, by: string, list: ChapterAyah[]) {
  try {
    const now = Date.now();
    const index: Record<string, number> = JSON.parse((await AsyncStorage.getItem(CACHE_INDEX)) ?? '{}');
    index[key] = now;
    const keep = Object.entries(index)
      .filter(([, t]) => now - t < CACHE_MS)
      .sort((a, b) => b[1] - a[1])
      .slice(0, CACHE_MAX);
    const drop = Object.keys(index).filter((k) => !keep.some(([kk]) => kk === k));
    await AsyncStorage.setItem(`munib.ch.${key}`, JSON.stringify({ t: now, by, list } satisfies Cached));
    if (drop.length) await AsyncStorage.multiRemove(drop.map((k) => `munib.ch.${k}`));
    await AsyncStorage.setItem(CACHE_INDEX, JSON.stringify(Object.fromEntries(keep)));
  } catch {
    // Storage full or unavailable: reading still works online.
  }
}

async function fromOffline(key: string): Promise<{ by: string; list: ChapterAyah[] }> {
  const raw = await AsyncStorage.getItem(`munib.ch.${key}`);
  const c = raw ? (JSON.parse(raw) as Cached) : null;
  if (!c || Date.now() - c.t > CACHE_MS) throw new Error('not saved');
  return { by: c.by, list: c.list };
}

/**
 * Loads a whole surah (Arabic, transliteration, translation) in one language.
 * Quran Foundation API first (licensed text); then the open dataset; then the copy saved on the phone.
 */
export function loadChapter(s: number, lang: LangId): Promise<ChapterAyah[]> {
  const key = `${lang}:${s}`;
  let p = chapterCache.get(key);
  if (!p) {
    p = fromQuranFoundation(s, lang)
      .catch(() => fromDataset(s, lang))
      .then((r) => {
        saveOffline(key, r.by, r.list);
        return r;
      })
      .catch(() => fromOffline(key))
      .then(({ by, list }) => {
        chapterReady.set(key, list);
        chapterBy.set(key, by);
        return list;
      });
    p.catch(() => chapterCache.delete(key));
    chapterCache.set(key, p);
  }
  return p;
}

/** The translation lines for a card in a language, or null while that surah is still loading. */
export function translationFor(v: Verse, lang: LangId): string[] | null {
  const own = v.tr[lang];
  if (own) return own;
  const c = loadedChapter(v.s, lang);
  if (c) return v.ar.map(([, n]) => c[n - 1]?.tr ?? '');
  return null;
}

/* ---------- attention ladder ---------- */

export const LEVELS = [
  { level: 1, name: 'Single ayat', at: 0 },
  { level: 2, name: 'Short passages', at: 25 },
  { level: 3, name: 'Short surahs', at: 75 },
  { level: 4, name: 'Longer readings', at: 150 },
];
export function levelFor(readings: number): number {
  let l = 1;
  for (const x of LEVELS) if (readings >= x.at) l = x.level;
  return l;
}

type Range = [string, MoodId[]];
const m = (s: string) => s.split(' ').filter(Boolean) as MoodId[];
/** 2–4 ayat that belong together. */
const PASSAGES: Range[] = [
  ['2:155-157', m('grieving strength')], ['3:190-191', m('guidance grateful')], ['13:28-29', m('anxious')], ['39:53-54', m('forgiveness')],
  ['33:41-43', m('grateful')], ['50:16-18', m('guidance')], ['59:18-19', m('guidance')], ['67:1-2', m('strength')], ['94:1-4', m('anxious grieving')],
  ['89:27-30', m('grieving')], ['3:26-27', m('strength')], ['7:55-56', m('forgiveness')], ['14:24-25', m('guidance')], ['2:45-46', m('strength')],
  ['17:80-81', m('anxious')], ['3:159-160', m('guidance')], ['16:96-97', m('strength')], ['18:109-110', m('guidance')], ['57:22-23', m('grieving anxious')],
  ['29:2-3', m('strength')], ['2:152-153', m('grateful strength')], ['93:6-8', m('grateful')],
];
/** Whole short surahs. */
const SHORT_SURAHS: [number, MoodId[]][] = [
  [1, m('guidance')], [93, m('grieving anxious')], [94, m('anxious')], [95, []], [97, m('grateful')], [99, []], [100, []], [101, []], [102, []],
  [103, m('guidance')], [105, []], [106, m('grateful')], [107, []], [108, m('grateful')], [109, m('guidance')], [110, m('forgiveness grateful')],
  [112, m('guidance')], [113, m('anxious')], [114, m('anxious')],
];
/** Longer readings, 4–13 ayat. */
const LONG: Range[] = [
  ['59:21-24', m('guidance')], ['3:190-194', m('forgiveness guidance')], ['2:1-5', m('guidance')], ['67:1-5', []], ['55:1-13', m('grateful')],
  ['96:1-5', m('guidance')], ['91:1-10', m('guidance')], ['25:63-67', m('guidance')], ['31:16-19', m('guidance')], ['23:1-9', m('guidance')],
  ['87:1-8', []], ['2:255-257', m('anxious strength')], ['17:23-27', m('guidance')], ['36:1-9', []], ['49:10-13', m('guidance')], ['2:284-286', m('forgiveness strength')],
];

const parse = (r: string) => {
  const [s, ab] = r.split(':');
  const [a, b] = ab.split('-').map(Number);
  return { s: Number(s), a, b: b ?? a };
};

function makeVerse(s: number, a: number, b: number, tags: MoodId[], c: ChapterAyah[], lang: LangId): Verse {
  const [name, ar_name, meaning] = SURAHS[s - 1];
  const ayat = c.slice(a - 1, b);
  return {
    k: a === b ? `${s}:${a}` : `${s}:${a}-${b}`,
    s, a, b, name, ar_name, meaning,
    ar: ayat.map((x) => [x.ar, x.n] as [string, number]),
    tl: ayat.map((x) => x.tl),
    tr: { [lang]: ayat.map((x) => x.tr) },
    note: '',
    tags,
    gen: true,
  };
}

/** Builds one card for any range, e.g. "67:1-5" (used for saved ayat and the reader). */
export async function verseForKey(k: string, lang: LangId): Promise<Verse | null> {
  const cur = VERSES.find((v) => v.k === k) ?? PICKS.find((v) => v.k === k);
  if (cur) return cur;
  const mm = k.match(/^(\d+):(\d+)(?:-(\d+))?$/);
  if (!mm) return null;
  const s = +mm[1], a = +mm[2], b = +(mm[3] ?? mm[2]);
  const c = await loadChapter(s, lang);
  return makeVerse(s, a, b, [], c, lang);
}

/**
 * The extra, longer cards the attention ladder mixes into one round of the feed.
 * Level 2 adds short passages, level 3 whole short surahs, level 4 longer readings.
 */
export async function ladderCards(level: number, round: number, mood: MoodId | null, lang: LangId): Promise<Verse[]> {
  if (level < 2) return [];
  const r = seeded(SESSION + round * 31 + level * 7);
  const curated = new Set(VERSES.map((v) => v.k));
  const pick = <T,>(arr: T[], n: number, tagsOf: (x: T) => MoodId[]) =>
    arr
      .map((x) => ({ x, sc: r() + (mood && tagsOf(x).includes(mood) ? 1 : 0) }))
      .sort((p, q) => q.sc - p.sc)
      .slice(0, n)
      .map((o) => o.x);
  const wanted: { s: number; a: number; b: number; tags: MoodId[] }[] = [];
  for (const [rg, tags] of pick(PASSAGES, level === 2 ? 8 : 6, (x) => x[1])) wanted.push({ ...parse(rg), tags });
  if (level >= 3) for (const [s, tags] of pick(SHORT_SURAHS, 6, (x) => x[1])) wanted.push({ s, a: 1, b: SURAHS[s - 1][3], tags });
  if (level >= 4) for (const [rg, tags] of pick(LONG, 6, (x) => x[1])) wanted.push({ ...parse(rg), tags });
  const chapters = await Promise.all(wanted.map((w) => loadChapter(w.s, lang).catch(() => null)));
  const out: Verse[] = [];
  wanted.forEach((w, i) => {
    const c = chapters[i];
    if (!c) return;
    const v = makeVerse(w.s, w.a, w.b, w.tags, c, lang);
    if (!curated.has(v.k)) out.push(v);
  });
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Interleaves ladder cards into a round: more of them, and closer together, at higher levels. */
export function interleave(curated: Verse[], extras: Verse[], level: number): Verse[] {
  if (!extras.length) return curated;
  const gap = level === 2 ? 2 : 1;
  const per = level >= 4 ? 2 : 1;
  const out: Verse[] = [];
  let ci = 0, ei = 0;
  while (ci < curated.length) {
    for (let g = 0; g < gap && ci < curated.length; g++) out.push(curated[ci++]);
    for (let g = 0; g < per && ei < extras.length; g++) out.push(extras[ei++]);
  }
  return out;
}

export const ayahKeys = (v: Verse) => v.ar.map(([, n]) => `${v.s}:${n}`);

/* ---------- "In order": the whole Quran as a feed ---------- */

/**
 * One surah as bite-size cards, in order, starting at ayah `from`.
 * Very short ayat are grouped (up to 4, about 10 words) so a card is never just two words; longer ayat stand alone.
 */
export async function orderCards(s: number, lang: LangId, from = 1): Promise<Verse[]> {
  const c = await loadChapter(s, lang);
  const out: Verse[] = [];
  let a = Math.max(1, Math.min(from, c.length));
  while (a <= c.length) {
    let b = a;
    let words = ayahWords(c[a - 1].ar).length;
    while (b < c.length && words < 10 && b - a < 3) {
      const nw = ayahWords(c[b].ar).length;
      if (words + nw > 24) break;
      words += nw;
      b++;
    }
    out.push(makeVerse(s, a, b, [], c, lang));
    a = b + 1;
  }
  return out;
}

/**
 * A curated card shown with the Quran Foundation's text once its surah has loaded, so every card in the app
 * uses one licensed source (and word timings line up). The bundled text is the fallback until then, or offline.
 */
export function liveVerse(v: Verse, lang: LangId): Verse {
  const c = loadedChapter(v.s, lang);
  if (!c) return v;
  const ayat = v.ar.map(([, n]) => c[n - 1]);
  if (ayat.some((x) => !x?.ar)) return v;
  return { ...v, ar: ayat.map((x) => [x.ar, x.n] as [string, number]), tl: ayat.map((x) => x.tl), tr: { ...v.tr, [lang]: ayat.map((x) => x.tr) } };
}

/* ---------- word by word, and tafsir (Quran Foundation, through the "qf" function) ---------- */

/** For each ayah of a surah: its words as [Arabic, meaning, transliteration]. */
export type SurahWords = Record<number, [string, string, string][]>;
const wordsCache = new Map<string, Promise<SurahWords>>();

export function loadWords(s: number, lang: LangId): Promise<SurahWords> {
  const key = `${lang}:${s}`;
  let p = wordsCache.get(key);
  if (!p) {
    p = (async () => {
      if (!supabase) throw new Error('offline');
      const { data, error } = await supabase.functions.invoke('qf', { body: { s, words: true, lang } });
      if (error || !data?.words) throw error ?? new Error('no words');
      return data.words as SurahWords;
    })();
    p.catch(() => wordsCache.delete(key));
    wordsCache.set(key, p);
  }
  return p;
}

export type Tafsir = { by: string; keys: string[]; paragraphs: string[] };
const tafsirCache = new Map<string, Promise<Tafsir>>();

/** Tafsir HTML as plain paragraphs (headings kept as their own paragraph). */
function htmlParagraphs(html: string): string[] {
  const ent: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h\d|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (m) => ent[m] ?? m)
    .split(/\n+/)
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function loadTafsir(key: string, lang: LangId): Promise<Tafsir> {
  const id = `${lang}:${key}`;
  let p = tafsirCache.get(id);
  if (!p) {
    p = (async () => {
      if (!supabase) throw new Error('offline');
      const { data, error } = await supabase.functions.invoke('qf', { body: { key, tafsir: true, lang } });
      if (error || !data?.html) throw error ?? new Error('no tafsir');
      return { by: data.by as string, keys: (data.keys ?? []) as string[], paragraphs: htmlParagraphs(data.html as string) };
    })();
    p.catch(() => tafsirCache.delete(id));
    tafsirCache.set(id, p);
  }
  return p;
}

/**
 * An ayah's words as the reciter's timings count them: the small pause signs (ۖ ۗ ۚ …) that some texts
 * write as separate "words" are joined onto the word before, so word 5 on screen is word 5 in the audio
 * (and in the word-by-word meanings).
 */
const MARK_ONLY = /^[\u0610-\u061A\u06D6-\u06ED]+$/;
export function ayahWords(t: string): string[] {
  const out: string[] = [];
  let lead = '';
  for (const w of t.split(/\s+/)) {
    if (!w) continue;
    if (w === '۞') lead = '۞ ';
    else if (MARK_ONLY.test(w) && out.length) out[out.length - 1] += w;
    else {
      out.push(lead + w);
      lead = '';
    }
  }
  return out;
}
