import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorLiturgico } from './colorLiturgico.ts';

const color = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return colorLiturgico(new Date(y, m - 1, d)).color;
};
const check = (cases: Record<string, string>) => {
  for (const [iso, expected] of Object.entries(cases)) assert.equal(color(iso), expected, iso);
};

test('límites de cada tiempo, curso 2026-2027', () => {
  check({
    '2026-11-28': 'verde', '2026-11-29': 'morado', // I domingo de Adviento
    '2026-12-13': 'rosa', '2026-12-14': 'morado', '2026-12-24': 'morado',
    '2026-12-25': 'dorado', '2027-01-10': 'dorado', '2027-01-11': 'verde', // Bautismo del Señor
    '2027-02-09': 'verde', '2027-02-10': 'morado', // Ceniza
    '2027-03-07': 'rosa', '2027-03-21': 'rojo', '2027-03-22': 'morado',
    '2027-03-26': 'rojo', '2027-03-27': 'morado', '2027-03-28': 'dorado', // Pascua
    '2027-05-15': 'dorado', '2027-05-16': 'rojo', '2027-05-17': 'verde', // Pentecostés
    '2027-11-27': 'verde', '2027-11-28': 'morado',
  });
});

test('la Pascua cae donde debe en años conocidos', () => {
  for (const iso of ['2008-03-23', '2024-03-31', '2025-04-20', '2026-04-05', '2028-04-16', '2038-04-25']) {
    const [y, m, d] = iso.split('-').map(Number);
    assert.equal(color(iso), 'dorado', iso);
    assert.equal(colorLiturgico(new Date(y, m - 1, d - 1)).color, 'morado', `víspera de ${iso}`);
    assert.equal(colorLiturgico(new Date(y, m - 1, d - 2)).color, 'rojo', `Viernes Santo de ${iso}`);
  }
});

test('solemnidades', () => {
  check({
    '2026-12-08': 'dorado', // Inmaculada
    '2027-03-19': 'dorado', // San José
    '2027-05-23': 'dorado', // Trinidad
    '2027-05-30': 'dorado', // Corpus
    '2027-06-04': 'dorado', // Sagrado Corazón
    '2027-06-24': 'dorado', // San Juan Bautista
    '2027-06-29': 'rojo', // San Pedro y San Pablo
    '2027-08-15': 'dorado', // Asunción
    '2027-11-01': 'dorado', // Todos los Santos
    '2027-11-21': 'dorado', // Cristo Rey
  });
});

test('solemnidades que se trasladan', () => {
  check({
    '2024-12-08': 'morado', '2024-12-09': 'dorado', // Inmaculada en domingo de Adviento
    '2028-03-19': 'morado', '2028-03-20': 'dorado', // San José en domingo de Cuaresma
    '2008-03-19': 'morado', '2008-03-15': 'dorado', // San José en Semana Santa
    '2027-03-25': 'morado', // Anunciación en Semana Santa: pasa a Pascua, ya dorada
    '2012-03-25': 'morado', '2012-03-26': 'dorado', // Anunciación en domingo de Cuaresma
  });
});

test('la hora y el horario de verano no cambian el día', () => {
  assert.equal(colorLiturgico(new Date(2027, 2, 28, 0, 0, 1)).color, 'dorado');
  assert.equal(colorLiturgico(new Date(2027, 2, 28, 23, 59)).color, 'dorado');
});

test('es autónoma: Layout la incrusta con toString()', () => {
  const copy = new Function(`return (${colorLiturgico.toString()})`)();
  assert.deepEqual(copy(new Date(2026, 11, 21)), { color: 'morado', nombre: 'morado de Adviento' });
});
