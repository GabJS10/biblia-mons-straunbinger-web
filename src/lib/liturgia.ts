/**
 * Liturgia de la Palabra: traduce las citas del día (Evangelizo) a versículos
 * de esta edición. Sin imports de Astro, para poder probarlo con `node --test`.
 *
 * Las citas usan la numeración litúrgica moderna; Straubinger numera distinto
 * los salmos y varios capítulos, de ahí las tablas de conversión.
 */

/** Tramo de un capítulo, ya en la numeración de esta edición. */
export interface Segment {
  chapter: string;
  from: number;
  to: number;
}

export interface Citation {
  slug: string;
  /** Capítulo y versículos tal como los da la liturgia, p. ej. "33(32),2-3". */
  reference: string;
  segments: Segment[];
  /** Sin equivalencia fiable de versículos: se muestra el capítulo completo. */
  wholeChapter: boolean;
  /** Los números de versículo de esta edición no son los de la cita. */
  renumbered: boolean;
}

/** Abreviaturas de Evangelizo (y variantes españolas) → slug de `bookOrder`. */
export const BOOKS: Record<string, string> = {
  gn: 'genesis', ex: 'exodo', lv: 'levitico', nb: 'numeros', nm: 'numeros', dt: 'deuteronomio',
  jos: 'josue', jg: 'jueces', jue: 'jueces', rt: 'rut', rut: 'rut',
  '1s': 'i-de-reyes-1-samuel', '2s': 'ii-de-reyes-2-samuel',
  '1r': 'iii-de-reyes-1-reyes', '2r': 'iv-de-reyes-2-reyes',
  '1ch': 'i-paralipomenos-1-cronicas', '1cro': 'i-paralipomenos-1-cronicas',
  '2ch': 'ii-paralipomenos-2-cronicas', '2cro': 'ii-paralipomenos-2-cronicas',
  esd: 'esdras', ne: 'nehemias', tb: 'tobias', jdt: 'judit', est: 'ester',
  '1m': '1-macabeos', '1mac': '1-macabeos', '2m': '2-macabeos', '2mac': '2-macabeos',
  jb: 'job', ps: 'salmos', sal: 'salmos', pr: 'proverbios',
  qo: 'eclesiastes-qoelet', ecl: 'eclesiastes-qoelet', ct: 'cantar-de-los-cantares',
  sg: 'sabiduria', sb: 'sabiduria', si: 'eclesiastico-o-ben-sira', eclo: 'eclesiastico-o-ben-sira',
  is: 'isaias', jr: 'jeremias', lm: 'lamentaciones', ba: 'baruc', ez: 'ezequiel', dn: 'daniel',
  os: 'oseas', jl: 'joel', am: 'amos', ab: 'abdias', abd: 'abdias', jon: 'jonas', mi: 'miqueas',
  miq: 'miqueas', na: 'nahum', ha: 'habacuc', hab: 'habacuc', so: 'sofonias', sof: 'sofonias',
  ag: 'ageo', za: 'zacarias', zac: 'zacarias', ml: 'malaquias', mal: 'malaquias',
  mt: 'mateo', mc: 'marcos', lc: 'lucas', jn: 'juan', ac: 'hechos-de-los-apostoles',
  hch: 'hechos-de-los-apostoles', rm: 'romanos', '1co': '1-corintios', '2co': '2-corintios',
  ga: 'galatas', ep: 'efesios', ef: 'efesios', ph: 'filipenses', flp: 'filipenses', col: 'colosenses',
  '1th': '1-tesalonicenses', '1ts': '1-tesalonicenses', '2th': '2-tesalonicenses', '2ts': '2-tesalonicenses',
  '1tm': '1-timoteo', '2tm': '2-timoteo', tt: 'tito', phm: 'filemon', flm: 'filemon',
  he: 'hebreos', heb: 'hebreos', jc: 'santiago', st: 'santiago', '1p': '1-pedro', '2p': '2-pedro',
  '1jn': '1-juan', '2jn': '2-juan', '3jn': '3-juan', jude: 'judas', jud: 'judas', ap: 'apocalipsis',
};

const SINGLE_CHAPTER = new Set(['abdias', 'filemon', '2-juan', '3-juan', 'judas']);

/** Straubinger traduce aquí la Vulgata, cuyo texto no casa verso a verso. */
const VULGATE_TEXT = new Set(['eclesiastico-o-ben-sira', 'tobias', 'judit', 'ester']);

/**
 * [capítulo litúrgico, desde versículo, capítulo local, desfase].
 * Se aplica la última regla que cumpla; sin regla, coinciden. Comprobadas
 * contra el texto de `src/content/books`.
 */
const SHIFTS: Record<string, [number, number, number, number][]> = {
  genesis: [[32, 1, 31, 54], [32, 2, 32, -1]],
  exodo: [[21, 37, 22, -36], [22, 1, 22, 1]],
  levitico: [[5, 20, 6, -19], [6, 1, 6, 7]],
  numeros: [[17, 1, 16, 35], [17, 16, 17, -15]],
  deuteronomio: [[13, 1, 12, 31], [13, 2, 13, -1], [23, 1, 22, 29], [23, 2, 23, -1], [28, 69, 29, -68], [29, 1, 29, 1]],
  'ii-de-reyes-2-samuel': [[19, 1, 18, 32], [19, 2, 19, -1]],
  'iii-de-reyes-1-reyes': [[5, 1, 4, 20], [5, 15, 5, -14]],
  'iv-de-reyes-2-reyes': [[12, 1, 11, 20], [12, 2, 12, -1]],
  'i-paralipomenos-1-cronicas': [[5, 27, 6, -26], [6, 1, 6, 15]],
  'ii-paralipomenos-2-cronicas': [[1, 18, 2, -17], [2, 1, 2, 1], [13, 23, 14, -22], [14, 1, 14, 1]],
  nehemias: [[3, 33, 4, -32], [4, 1, 4, 6], [10, 1, 9, 37], [10, 2, 10, -1]],
  '1-macabeos': [[1, 10, 1, 1], [1, 31, 1, 2], [1, 52, 1, 3]],
  job: [[40, 1, 39, 30], [40, 6, 40, -5], [41, 1, 40, 27], [41, 2, 41, -1]],
  'eclesiastes-qoelet': [[6, 12, 7, -11], [7, 1, 7, 1]],
  'cantar-de-los-cantares': [[1, 2, 1, -1], [7, 2, 7, -1]],
  sabiduria: [[5, 14, 5, 1], [6, 1, 6, 1], [6, 22, 6, 2], [11, 15, 11, 1]],
  isaias: [[8, 23, 9, -22], [9, 1, 9, 1], [64, 1, 64, 1]],
  jeremias: [[8, 23, 9, -22], [9, 1, 9, 1]],
  ezequiel: [[21, 1, 20, 44], [21, 6, 21, -5]],
  daniel: [[6, 1, 5, 30], [6, 2, 6, -1]],
  oseas: [[2, 1, 1, 9], [2, 3, 2, -2], [12, 1, 11, 11], [12, 2, 12, -1]],
  joel: [[3, 1, 2, 27], [4, 1, 3, 0]],
  jonas: [[2, 10, 2, -1]],
  miqueas: [[4, 14, 5, -13], [5, 1, 5, 1]],
  nahum: [[2, 1, 1, 14], [2, 2, 2, -1]],
  ageo: [[1, 15, 2, -14], [2, 1, 2, 1]],
  zacarias: [[2, 1, 1, 17], [2, 5, 2, -4]],
  malaquias: [[3, 19, 4, -18]],
};

/**
 * Versículos que esta edición parte en dos al final del capítulo: el litúrgico
 * equivale al local indicado MÁS el siguiente.
 */
const SPLIT_LAST: Record<string, number> = {
  'salmos 14': 5,
  'salmos 103': 35,
  'sabiduria 2': 24,
  'sabiduria 9': 18,
  '2-macabeos 12': 45,
};

/** Salmos citados con la numeración latina y letra. */
const LATIN_PSALMS: Record<string, number> = { '9A': 9, '9B': 10, '113A': 114, '113B': 115 };

/** Salmo hebreo → capítulo local (numeración Vulgata, con 9a/9b y 113a/113b). */
function localPsalm(n: number, v: number): [string, number] {
  if (n <= 8 || n >= 148) return [String(n), v];
  if (n === 9) return ['9a', v];
  if (n === 10) return ['9b', v];
  if (n === 114) return ['113a', v];
  if (n === 115) return ['113b', v];
  if (n === 116) return v < 10 ? ['114', v] : ['115', v - 9];
  if (n === 147) return v < 12 ? ['146', v] : ['147', v - 11];
  return [String(n - 1), v];
}

function toLocal(slug: string, chapter: number, verse: number, letter: string): [string, number] {
  if (slug === 'salmos') return localPsalm(chapter, verse);
  // La segunda mitad de Is 63,19 ("¡Oh, si rasgaras los cielos!") abre aquí el 64.
  if (slug === 'isaias' && chapter === 63 && verse === 19 && letter.startsWith('b')) return ['64', 1];
  const rule = SHIFTS[slug]?.filter(([c, from]) => c === chapter && verse >= from).pop();
  return rule ? [String(rule[2]), verse + rule[3]] : [String(chapter), verse];
}

const PART = /^(?:(\d+[AB]?)(?:\([^)]*\))?,)?(\d+)([a-z]*)(?:-(?:(\d+),)?(\d+)([a-z]*))?$/;

/**
 * "Ap 18,1-2.21-23.19,1-3.9a." → tramos locales. Devuelve `null` si no se
 * entiende entera: mejor mostrar solo la cita que un texto equivocado.
 */
export function parseCitation(raw: string): Citation | null {
  const match = raw.trim().replace(/\.$/, '').match(/^(\S+)\s+(.+)$/);
  if (!match) return null;
  const slug = BOOKS[match[1].toLowerCase().replaceAll('_', '')];
  if (!slug) return null;
  const reference = match[2];
  const wholeChapter = VULGATE_TEXT.has(slug);

  let chapter = SINGLE_CHAPTER.has(slug) ? 1 : 0;
  let renumbered = false;
  const segments: Segment[] = [];
  for (const part of reference.replace(/\s+/g, '').split(/[.;]/)) {
    // "17n.p-r": más trozos del mismo versículo, que ya se muestra entero.
    if (segments.length && /^[a-z]+(-[a-z]+)?$/.test(part)) continue;
    const m = part.match(PART);
    if (!m) return null;
    if (m[1]) chapter = (slug === 'salmos' && LATIN_PSALMS[m[1]]) || Number(m[1]);
    if (!chapter) return null;
    const startChapter = chapter;
    if (m[4]) chapter = Number(m[4]);

    if (wholeChapter) {
      for (let c = startChapter; c <= chapter; c++) {
        // Las oraciones de Est 4,17a-z van aparte en la Vulgata: 13 y 14.
        const local = slug === 'ester' && c === 4 && Number(m[2]) === 17 && m[3] ? ['13', '14'] : [String(c)];
        for (const id of local) {
          if (!segments.some((s) => s.chapter === id)) segments.push({ chapter: id, from: 1, to: Infinity });
        }
      }
      continue;
    }

    const endVerse = Number(m[5] ?? m[2]);
    const endLetter = m[5] ? m[6] : m[3];
    let [c1, from] = toLocal(slug, startChapter, Number(m[2]), m[3]);
    let [c2, to] = toLocal(slug, chapter, endVerse, endLetter);
    if (from !== Number(m[2]) || to !== endVerse) renumbered = true;
    // La letra "c" en adelante ya es la segunda mitad (Sal 104,35c: "Bendice, alma mía").
    if (from === SPLIT_LAST[`${slug} ${c1}`] && m[3] >= 'c') from++;
    if (to === SPLIT_LAST[`${slug} ${c2}`] && (!endLetter || /[c-z]/.test(endLetter))) to++;
    if (c1 === c2) {
      if (to < from) return null;
      segments.push({ chapter: c1, from, to });
      continue;
    }
    segments.push({ chapter: c1, from, to: Infinity });
    for (let c = parseInt(c1) + 1; c < parseInt(c2); c++) {
      segments.push({ chapter: String(c), from: 1, to: Infinity });
    }
    segments.push({ chapter: c2, from: 1, to });
  }
  return { slug, reference, segments, wholeChapter, renumbered };
}

/**
 * Versículos de un tramo. Si falta el número inicial, empieza en el anterior:
 * el scraper dejó algunos versículos unidos al previo (Jn 2,3 está en el 2,2).
 */
export function selectVerses<V extends { number: number }>(verses: V[], { from, to }: Segment): V[] {
  const start = Math.max(...verses.map((v) => v.number).filter((n) => n <= from));
  return verses.filter((v) => v.number >= (Number.isFinite(start) ? start : from) && v.number <= to);
}

/** Días hacia atrás y hacia delante que sirve Evangelizo. */
export const MAX_DAYS = 30;

/** ¿Sirve Evangelizo ese día? Cuenta desde la fecha UTC, no desde la del lector. */
export function inRange(date: Date, now: Date): boolean {
  const utcToday = new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return date >= addDays(utcToday, -MAX_DAYS) && date <= addDays(utcToday, MAX_DAYS);
}

export function toISO(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD` → fecha local, o `null` si no existe (p. ej. 2026-02-31). */
export function parseISO(value: string | null): Date | null {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toISO(date) === value ? date : null;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
