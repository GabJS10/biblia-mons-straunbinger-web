/**
 * Color litúrgico de un día (calendario romano general).
 *
 * `Layout.astro` la incrusta con `toString()` en el <head> para aplicar el color
 * antes del primer pintado: no puede usar nada de fuera de su cuerpo.
 *
 * El dorado sustituye al blanco, ilegible como acento sobre fondo claro.
 * shortcut: sin memorias ni fiestas de santos ni calendarios propios de cada
 * país; el Corpus va en domingo. Si se quieren, hará falta un calendario externo.
 */
export function colorLiturgico(date: Date): { color: string; nombre: string } {
  const year = date.getFullYear();
  // Días enteros desde 1970: así el horario de verano no estorba. El 1-1-1970 fue jueves.
  const day = (month: number, d: number) => Date.UTC(year, month - 1, d) / 864e5;
  const weekday = (n: number) => (n + 4) % 7;
  const today = day(date.getMonth() + 1, date.getDate());

  // Domingo de Pascua (algoritmo gregoriano anónimo).
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const p = h + l - 7 * m + 114;
  const easter = day(Math.floor(p / 31), (p % 31) + 1);

  const christmas = day(12, 25);
  const advent = christmas - (weekday(christmas) || 7) - 21;
  const baptism = day(1, 13) - weekday(day(1, 13)); // domingo siguiente al 6 de enero

  // En domingo de Adviento o Cuaresma, la solemnidad pasa al lunes.
  const moved = (n: number) => (weekday(n) === 0 ? n + 1 : n);
  const palms = easter - 7;
  const joseph = day(3, 19) >= palms ? palms - 1 : moved(day(3, 19));

  const is = (color: string, nombre: string) => ({ color, nombre: `${color} ${nombre}` });

  if (today >= christmas || today <= baptism) return is('dorado', 'de Navidad');
  if (today === easter + 49) return is('rojo', 'de Pentecostés');
  if (today >= easter && today < easter + 49) return is('dorado', 'de Pascua');
  if (today === palms) return is('rojo', 'del Domingo de Ramos');
  if (today === easter - 2) return is('rojo', 'del Viernes Santo');

  if (today === joseph) return is('dorado', 'de San José');
  if (today === moved(day(3, 25)) && today < palms) return is('dorado', 'de la Anunciación');
  if (today === easter + 56) return is('dorado', 'de la Santísima Trinidad');
  if (today === easter + 63) return is('dorado', 'del Corpus Christi');
  if (today === easter + 68) return is('dorado', 'del Sagrado Corazón');
  if (today === day(6, 24)) return is('dorado', 'de San Juan Bautista');
  if (today === day(6, 29)) return is('rojo', 'de San Pedro y San Pablo');
  if (today === day(8, 15)) return is('dorado', 'de la Asunción');
  if (today === day(11, 1)) return is('dorado', 'de Todos los Santos');
  if (today === advent - 7) return is('dorado', 'de Cristo Rey');
  if (today === moved(day(12, 8))) return is('dorado', 'de la Inmaculada');

  if (today === advent + 14) return is('rosa', 'del domingo de Gaudete');
  if (today >= advent) return is('morado', 'de Adviento');
  if (today === easter - 21) return is('rosa', 'del domingo de Laetare');
  if (today >= easter - 46 && today < easter) return is('morado', 'de Cuaresma');
  return is('verde', 'del Tiempo Ordinario');
}
