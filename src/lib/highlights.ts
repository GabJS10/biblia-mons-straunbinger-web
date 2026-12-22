/**
 * Capa de datos para resaltados y colecciones (Paso 7b).
 *
 * Aísla las consultas a Supabase de la UI del `HighlightPicker`. Todo corre en
 * el navegador con el cliente anon + la sesión del usuario; las políticas RLS
 * (ver la migración `..._create_highlights_and_collections.sql`) garantizan que
 * cada usuario solo toca sus propias filas, así que aquí NO se filtra por
 * `user_id` en los select (RLS lo hace); sí se envía `user_id` en insert/upsert
 * porque la política `with check` lo exige.
 *
 * Las colecciones se cachean en memoria durante la sesión de navegación: la
 * lista se reutiliza en cualquier capítulo sin refetch. El caché vive mientras
 * el documento no se recargue (cada navegación a otra página es un documento
 * nuevo y vuelve a pedir; es el trade-off aceptado en el paso).
 */
import { supabase } from './supabase';
import { getUserId } from './authState';
import type { Database } from '../types/supabase';

export type Collection = Database['public']['Tables']['collections']['Row'];
export type Highlight = Database['public']['Tables']['highlights']['Row'];

// Caché de colecciones del usuario, respaldado en `sessionStorage`.
//
// El sitio es multipágina: un caché en variable de módulo moría en cada
// navegación, así que `getCollections()` hacía un SELECT por cada capítulo
// abierto. `sessionStorage` sobrevive a las navegaciones dentro de la misma
// pestaña, pero no entre pestañas ni tras cerrar el navegador (justo lo que
// queremos para datos por-sesión). Toda lectura/escritura va con try/catch:
// si el storage no está disponible (SSR, modo privado), degrada a re-fetch.
// Guarda de quién es: en la misma pestaña puede entrar después otra persona.
const COLLECTIONS_CACHE_KEY = 'collections:v2';

function readCollectionsCache(): Collection[] | null {
  try {
    const raw = sessionStorage.getItem(COLLECTIONS_CACHE_KEY);
    const cached = raw ? JSON.parse(raw) : null;
    return cached?.userId === getUserId() && Array.isArray(cached?.collections)
      ? cached.collections
      : null;
  } catch {
    return null;
  }
}

function writeCollectionsCache(collections: Collection[], userId = getUserId()) {
  try {
    sessionStorage.setItem(COLLECTIONS_CACHE_KEY, JSON.stringify({ userId, collections }));
  } catch {
    /* sin storage: se degrada a re-fetch en la próxima llamada */
  }
}

/** Colecciones del usuario, cacheadas. `force` re-consulta ignorando el caché. */
export async function getCollections(force = false): Promise<Collection[]> {
  if (!force) {
    const cached = readCollectionsCache();
    if (cached) return cached;
  }
  const userId = getUserId(); // el que pide, por si cambia mientras llega la respuesta
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  const collections = data ?? [];
  if (userId === getUserId()) writeCollectionsCache(collections, userId);
  return collections;
}

/** Invalida el caché (p. ej. al cerrar sesión). */
export function clearCollectionsCache() {
  try {
    sessionStorage.removeItem(COLLECTIONS_CACHE_KEY);
  } catch {
    /* sin storage: no hay nada que limpiar */
  }
}

/** Crea una colección y la añade al caché para que aparezca sin refetch. */
export async function createCollection(name: string, userId: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .insert({ name, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  // Mantener el caché coherente para que aparezca sin re-fetch.
  const cached = readCollectionsCache();
  if (cached) writeCollectionsCache([...cached, data]);
  return data;
}

/** Resaltados del usuario para UN capítulo concreto (no todo su historial). */
export async function getChapterHighlights(
  bookSlug: string,
  chapter: string,
): Promise<Highlight[]> {
  const { data, error } = await supabase
    .from('highlights')
    .select('*')
    .eq('book_slug', bookSlug)
    .eq('chapter', chapter);
  if (error) throw error;
  return data ?? [];
}

/**
 * Crea un resaltado nuevo que cubre el rango `[verseStart, verseEnd]` (ambos
 * dentro del mismo capítulo). Desde el Paso 9a ya NO existe la constraint única
 * por versículo: se permiten rangos solapados, así que la creación es siempre un
 * `insert` normal (no un upsert). Reasignar la colección de un resaltado que ya
 * existe es un `update` por `id` — ver `moveHighlight`.
 *
 * El tap simple crea un rango de un solo versículo (`verseStart === verseEnd`);
 * la selección de texto para rangos de varios versículos llega en el Paso 9b.
 */
export async function createHighlight(input: {
  userId: string;
  bookSlug: string;
  chapter: string;
  verseStart: number;
  verseEnd: number;
  collectionId: string | null;
}): Promise<Highlight> {
  const { data, error } = await supabase
    .from('highlights')
    .insert({
      user_id: input.userId,
      book_slug: input.bookSlug,
      chapter: input.chapter,
      verse_start: input.verseStart,
      verse_end: input.verseEnd,
      collection_id: input.collectionId,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Referencia legible de un resaltado. Un solo versículo → `"Génesis 1:3"`; un
 * rango → `"Génesis 1:3-5"`. Se usa en todos los sitios donde antes se
 * construía la referencia a mano (picker del lector y "Mis resaltados").
 */
export function formatReference(
  bookName: string,
  chapter: string,
  verseStart: number,
  verseEnd: number,
): string {
  const range = verseStart === verseEnd ? `${verseStart}` : `${verseStart}-${verseEnd}`;
  return `${bookName} ${chapter}:${range}`;
}

/** Elimina un resaltado por su id. */
export async function deleteHighlight(id: string): Promise<void> {
  const { error } = await supabase.from('highlights').delete().eq('id', id);
  if (error) throw error;
}

/**
 * TODOS los resaltados del usuario (cualquier libro/capítulo), para la página
 * "Mis resaltados". RLS filtra por usuario; se ordenan por `created_at`
 * descendente (más recientes primero) para el render agrupado.
 */
export async function getAllHighlights(): Promise<Highlight[]> {
  // Por páginas: la API corta cada respuesta (1000 filas por defecto) sin avisar.
  const PAGE = 500;
  const all: Highlight[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('highlights')
      .select('*')
      .order('created_at', { ascending: false })
      .order('id') // desempate: sin él, una fila podría saltar de página
      .range(all.length, all.length + PAGE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

/** Renombra una colección y refresca el caché en memoria. */
export async function renameCollection(id: string, name: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .update({ name })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  const cached = readCollectionsCache();
  if (cached) {
    writeCollectionsCache(cached.map((c) => (c.id === id ? { ...c, name: data.name } : c)));
  }
  return data;
}

/**
 * Borra una colección. Por el `on delete set null` del esquema, sus highlights
 * NO se borran: quedan sueltos (collection_id = null) automáticamente, sin
 * lógica extra aquí. Se quita del caché en memoria.
 */
export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from('collections').delete().eq('id', id);
  if (error) throw error;
  const cached = readCollectionsCache();
  if (cached) writeCollectionsCache(cached.filter((c) => c.id !== id));
}

/**
 * Mueve un resaltado existente a otra colección (o a "sin colección" con
 * `collectionId = null`) actualizando su `collection_id`.
 */
export async function moveHighlight(
  highlightId: string,
  collectionId: string | null,
): Promise<Highlight> {
  const { data, error } = await supabase
    .from('highlights')
    .update({ collection_id: collectionId })
    .eq('id', highlightId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
