import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bookOrder } from '../data/bookOrder.ts';
import { BOOKS, addDays, inRange, parseCitation, parseISO, selectVerses, toISO } from './liturgia.ts';

type Verse = { number: number; text: string };
type Chapter = { chapter: number; label?: string; verses: Verse[] };

const load = (slug: string): Chapter[] =>
  JSON.parse(readFileSync(new URL(`../content/books/${slug}.json`, import.meta.url), 'utf8')).chapters;

function textOf(raw: string): string {
  const citation = parseCitation(raw);
  assert.ok(citation, raw);
  const chapters = load(citation.slug);
  return citation.segments
    .flatMap((s) => {
      const chapter = chapters.find((c) => (c.label ?? String(c.chapter)) === s.chapter);
      assert.ok(chapter, `${raw}: no existe el capítulo ${s.chapter}`);
      const verses = selectVerses(chapter.verses, s);
      assert.ok(verses.length, `${raw}: tramo vacío`);
      return verses.map((v) => v.text);
    })
    .join(' ');
}

const segs = (raw: string) =>
  parseCitation(raw)?.segments.map((s) => `${s.chapter}:${s.from}-${s.to}`).join(' ');

test('cada abreviatura apunta a un libro y todos los libros tienen una', () => {
  assert.deepEqual(new Set(Object.values(BOOKS)), new Set(bookOrder.map((b) => b.slug)));
});

test('formatos de cita', () => {
  assert.equal(segs('Ez 34,11-12.15-17.'), '34:11-12 34:15-17');
  assert.equal(segs('1_Co 15,20-26.28.'), '15:20-26 15:28-28');
  assert.equal(segs('Ps 98(97),1.2-3ab.7-8.9.'), '97:1-1 97:2-3 97:7-8 97:9-9');
  assert.equal(segs('Ap 18,1-2.21-23.19,1-3.9a.'), '18:1-2 18:21-23 19:1-3 19:9-9');
  assert.equal(segs('Is 52,13-53,12.'), '52:13-Infinity 53:1-12');
  assert.equal(segs('Phm 7-20.'), '1:7-20');
  assert.equal(segs('Is 63,16b-17.19b.64,2b-7.'), '63:16-17 64:1-1 64:3-8');
});

test('lo que no se entiende no se adivina', () => {
  for (const raw of ['', 'Xx 1,2', 'Mt', 'Mt 5', 'Mt 5,1-x', 'Mt 5,9-3']) assert.equal(parseCitation(raw), null, raw);
});

test('la conversión de numeración da el texto litúrgico', () => {
  const cases: [string, RegExp][] = [
    ['Gn 32,23', /Jacob|vado|noche/], ['Ex 8,1', /Extiende tu mano/], ['Nb 17,16', /Habló Yahvé a Moisés/],
    ['Dt 13,2', /profeta/], ['2_S 19,1', /conmovido/], ['1_R 5,15', /Hiram/], ['Jb 40,3', /Job respondió/],
    ['1_M 1,10', /Antíoco/], ['1_M 1,41', /expidió cartas/], ['1_M 1,54', /Casleu/], ['1_M 1,62', /resolvieron/],
    ['Ct 1,2', /Béseme/], ['Sg 5,15', /justos vivirán/], ['Sg 6,1', /Escuchad/], ['Sg 6,12', /Luminosa/],
    ['Sg 6,22', /qué cosa es la sabiduría/], ['Sg 11,22', /granito/],
    ['Is 8,23', /lobreguez/], ['Is 9,1', /andaba en tinieblas/], ['Is 9,5', /Niño nos ha nacido/],
    ['Is 63,19b', /rasgaras los cielos/], ['Is 64,7', /nuestro alfarero/], ['Jr 8,23', /Quién diera/],
    ['Dn 6,2', /ciento veinte/], ['Os 2,16', /al corazón/], ['Os 2,25', /Sembraré/], ['Jl 3,1', /derramaré mi Espíritu/],
    ['Jl 4,1', /repatriare/], ['Jon 2,3', /Clamé a Yahvé/], ['Jon 2,11', /vomitó/], ['Ag 2,2', /Habla a Zorobabel/],
    ['Ag 2,23', /te tomaré/], ['Za 2,14', /alégrate, hija de Sión/], ['Ml 3,19', /arderá como un horno/], ['Ml 3,23', /Elías/],
    ['Ps 23(22),1', /mi pastor/], ['Ps 10(9),1', /te estás lejos/], ['Ps 114(113A),1', /salió de Egipto/],
    ['Ps 115(113B),1', /No a nosotros/], ['Ps 116(115),10', /tenía confianza/], ['Ps 147(147),12', /oh Jerusalén/],
    ['Ps 147(146),1', /salmodiad/], ['Jn 2,3', /No tienen vino/],
  ];
  for (const [raw, expected] of cases) assert.match(textOf(raw), expected, raw);
});

test('finales que esta edición parte en dos versículos', () => {
  assert.match(textOf('Ps 15(14),2-3a.3bc-4ab.5.'), /no será conmovido jamás/);
  assert.match(textOf('Ps 104(103),1-2a.24.35c.'), /Bendice, alma mía, a Yahvé! ¡Hallelú/);
  assert.doesNotMatch(textOf('Ps 104(103),1-2a.24.35c.'), /Sean quitados/);
  assert.match(textOf('Ps 104(103),35.'), /Sean quitados.*Bendice/);
  assert.match(textOf('Sg 2,23-24.'), /los que son de su bando/);
  assert.match(textOf('Sg 9,13-18.'), /fueron salvados/);
  assert.match(textOf('2_M 12,43-45.'), /rogar por los difuntos/);
});

test('versículos con el número corregido', () => {
  assert.doesNotMatch(textOf('Ex 12,1-8.11-14.'), /crudo/);
  assert.match(textOf('Ps 109(108),26.'), /^Ayúdame/);
  assert.match(textOf('Ps 77(76),6.'), /^Pienso en los días antiguos/);
  assert.match(textOf('Lc 13,29.'), /^y del oriente/);
});

test('variantes de cita', () => {
  assert.equal(segs('Est 4,17n.p-r.aa-bb.gg-hh.'), '13:1-Infinity 14:1-Infinity');
  assert.equal(segs('Ps 9A(9),2-3.'), '9a:2-3');
  assert.equal(segs('Is 52,13;53,1-2.'), '52:13-13 53:1-2');
  assert.equal(parseCitation('Is 9,1-6.')?.renumbered, true);
  assert.equal(parseCitation('Ps 98(97),1-2.')?.renumbered, false);
});

test('el rango sigue la fecha UTC', () => {
  const now = new Date('2026-12-22T00:30:00Z');
  assert.equal(inRange(parseISO('2026-11-21')!, now), false);
  assert.equal(inRange(parseISO('2026-11-22')!, now), true);
  assert.equal(inRange(parseISO('2027-01-21')!, now), true);
  assert.equal(inRange(parseISO('2027-01-22')!, now), false);
});

test('los libros traducidos de la Vulgata muestran el capítulo entero', () => {
  assert.equal(parseCitation('Si 3,2-6.12-14.')?.wholeChapter, true);
  assert.equal(segs('Si 3,2-6.12-14.'), '3:1-Infinity');
  assert.equal(segs('Est 4,17k-17m.'), '13:1-Infinity 14:1-Infinity');
});

test('fechas', () => {
  assert.equal(parseISO('2026-02-31'), null);
  assert.equal(parseISO('hoy'), null);
  assert.equal(parseISO(null), null);
  assert.equal(toISO(addDays(parseISO('2026-12-31')!, 1)), '2027-01-01');
});
