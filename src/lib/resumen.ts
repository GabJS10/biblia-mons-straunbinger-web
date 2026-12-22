/** Comienzo de un texto para la meta descripción: sin espacios sobrantes y cortado entre palabras. */
export function resumen(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').replace(/ ([,.;:!?»”)])/g, '$1').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max); // el carácter `max` se reserva para "…"
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:¡¿«“(—-]+$/, '')}…`;
}

/** Primeros párrafos de un Markdown, sin encabezados ni marcas. */
export function plainMarkdown(md: string): string {
  return md
    .replace(/^\s*(#|---).*$/gm, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>|[*_]+|^>\s?|\\/gm, '');
}
