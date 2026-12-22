/**
 * Lecturas de la misa en el navegador: citas de Evangelizo y texto del endpoint
 * propio `/api/verses/`. Lo usan la portada y `/liturgia/`.
 */
export interface Verse {
  number: number;
  text: string;
  notes?: string[];
}

export const READINGS = [
  ['FR', 'Primera lectura'],
  ['PS', 'Salmo'],
  ['SR', 'Segunda lectura'],
  ['GSP', 'Evangelio'],
] as const;

const FEED = 'https://feed.evangelizo.org/v2/reader.php';

/** `isValid` decide qué se acepta y se guarda: la fuente puede responder 200 con un error. */
async function askFeed(date: string, params: string, isValid: (value: string) => boolean): Promise<string> {
  const key = `liturgia:${date}:${params}`;
  try {
    const saved = sessionStorage.getItem(key);
    if (saved !== null && isValid(saved)) return saved;
  } catch {
    /* sin storage: se pide */
  }
  // Sin límite de tiempo, una respuesta colgada dejaría la página cargando para siempre.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10_000);
  try {
    const res = await fetch(`${FEED}?date=${date.replaceAll('-', '')}&lang=SP&${params}`, { signal: abort.signal });
    const body = await res.text();
    // Al pasarse de peticiones responde 429 vacío; fuera de rango, 200 con una página HTML.
    if (!res.ok || /^\s*<!doctype/i.test(body)) throw new Error(`Evangelizo: ${res.status}`);
    const value = new DOMParser().parseFromString(body, 'text/html').body.textContent!.trim();
    if (!isValid(value)) throw new Error('Evangelizo: respuesta inesperada');
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* sin storage: no se recuerda */
    }
    return value;
  } finally {
    clearTimeout(timer);
  }
}

/** Cita en bruto; '' si ese día no hay (solo la segunda lectura puede faltar). */
export function getCitation(date: string, code: string): Promise<string> {
  return askFeed(date, `type=reading_st&content=${code}`, (value) =>
    value === '' ? code === 'SR' : /^\S+\s\d/.test(value),
  );
}

export async function getVerses(slug: string, chapter: string): Promise<Verse[]> {
  const res = await fetch(`/api/verses/${slug}/${chapter}.json`);
  if (!res.ok) throw new Error(`Capítulo: ${res.status}`);
  return (await res.json()).verses;
}

/** Nombre litúrgico del día ("Feria de Adviento…"). */
export function getDayTitle(date: string): Promise<string> {
  return askFeed(date, 'type=liturgic_t', (value) => value !== '');
}
