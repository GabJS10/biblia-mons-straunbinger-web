/**
 * Endpoint JSON prerenderizado con el texto de un capítulo.
 *
 * `/api/verses/[slug]/[chapter].json` — un archivo estático por cada
 * combinación libro/capítulo real (misma fuente que `[slug]/[capitulo]/`).
 * El sitio sigue siendo 100% estático: `getStaticPaths` materializa estas
 * rutas como archivos JSON en `dist/` durante el build, no como API dinámica.
 *
 * Lo consumen la tarjeta compartible ("Mis resaltados") y la liturgia del día
 * (`/liturgia/`) para obtener el texto real de cualquier capítulo sin cargar
 * toda la Biblia. Payload: `{ verses: [{ number, text, notes? }] }`; `notes`
 * trae los comentarios de Straubinger y solo aparece si el versículo los tiene.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';

export const getStaticPaths: GetStaticPaths = async () => {
  const books = await getCollection('books');
  return books.flatMap((entry) =>
    entry.data.chapters.map((chapter) => ({
      // Mismo id de capítulo que la ruta del lector: `label` si existe
      // (Salmos 9a/9b…), si no el número. Es el valor que se guarda en
      // `highlights.chapter`, así que el cliente puede pedir la URL directa.
      params: { slug: entry.id, chapter: chapter.label ?? String(chapter.chapter) },
      props: {
        verses: chapter.verses.map((v) => {
          const notes = v.footnoteRefs
            .map((id) => entry.data.footnotes[String(id)])
            .filter((note) => note !== undefined);
          return { number: v.number, text: v.text, ...(notes.length > 0 && { notes }) };
        }),
      },
    })),
  );
};

export const GET: APIRoute = ({ props }) => {
  const { verses } = props as { verses: { number: number; text: string; notes?: string[] }[] };
  return new Response(JSON.stringify({ verses }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
