import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plainMarkdown, resumen } from './resumen.ts';

test('resumen limpia, respeta el máximo y corta entre palabras', () => {
  assert.equal(resumen('Al  principio , creó Dios .', 50), 'Al principio, creó Dios.');
  const cut = resumen('En el principio el Verbo era, y el Verbo era junto a Dios', 32);
  assert.equal(cut, 'En el principio el Verbo era, y…');
  assert.equal(resumen('Bienaventurado el varón, que no sigue', 27), 'Bienaventurado el varón…');
});

test('plainMarkdown quita encabezados y marcas', () => {
  assert.equal(plainMarkdown('## Título\n\nEl **“médico”** y (_otro_) [enlace](/x).').trim(), 'El “médico” y (otro) enlace.');
});
