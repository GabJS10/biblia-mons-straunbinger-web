# Paso 11 — Liturgia de la Palabra de cada día

Página `/liturgia/` con las lecturas de la misa del día (primera lectura, salmo,
segunda lectura si la hay y evangelio) en la traducción de Straubinger, con sus
notas. Abre en hoy y permite ir al día anterior o siguiente (`?fecha=YYYY-MM-DD`).

## Decisiones

- **Las citas se piden desde el navegador** a Evangelizo
  (`feed.evangelizo.org/v2/reader.php`): sin servidor ni tareas programadas. Se
  descartó copiarlas en el build cada día, que aguanta caídas pero obliga a
  mantener una tarea. Se guardan en `sessionStorage`
  si tienen la forma esperada.
- **El texto es propio**: sale de `/api/verses/[slug]/[chapter].json`, que ahora
  incluye `notes` en los versículos que tienen comentario.
- **Conversión de numeración** (`src/lib/liturgia.ts`): la liturgia sigue la
  numeración moderna y esta edición no siempre. Is 9,1 litúrgico es 9,2 aquí. Hay
  una tabla para los salmos, otra de desfases por capítulo y otra de versículos
  finales que esta edición parte en dos (Sal 15,5; 104,35; Sab 2,24; 9,18;
  2 Mac 12,45). Si los números visibles no coinciden con la cita, se avisa.
- **El rango de ±30 días se cuenta en UTC**, como hace la fuente.
- **Si falla una sola lectura** se muestran las demás, con aviso y reintento.
  Cada petición se abandona a los 10 segundos.
- **Eclesiástico, Tobías, Judit y Ester** siguen el texto de la Vulgata, sin
  correspondencia verso a verso: se muestra el capítulo completo con un aviso.
- Una cita que no se entiende se muestra sin texto; nunca se adivina.

**Fuera de alcance:** resaltar desde esta página, antífona del salmo y aleluya,
varias misas en un mismo día, calendario por país, uso sin conexión y las 8 notas
que cuelgan de títulos de sección.

## Riesgos

- **Dependencia externa.** Evangelizo es un servicio gratuito ajeno. Si cae o
  cambia el formato, no hay lecturas; la página avisa y ofrece reintentar.
- **Límite de peticiones.** Unas 240 seguidas provocaron respuestas 429 vacías.
  Sus cabeceras anuncian 100 por segundo y 2000 por minuto, pero el corte llegó
  antes, así que el umbral real no está claro. Cada día que se abre por primera vez en una
  sesión gasta 5 peticiones desde la IP del lector, así que una red compartida
  podría alcanzarlo.
- **Tamaño del build.** Las notas aumentan `dist/api` (ver Mediciones).
- **Versículos mal numerados en el origen.** Se corrigieron los cuatro que
  afectaban a lecturas (Ex 12,9; Sal 76,6; Sal 108,26; Lc 13,29), pero quedan
  otros capítulos con números repetidos o ausentes. Cuando un versículo está
  unido al anterior (Jn 2,3 está dentro de 2,2), la lectura empieza en ese
  anterior. El "24" tras Jn 18,13 no es un error: Straubinger lo coloca ahí.

## Pruebas

`pnpm test` comprueba los formatos de cita y las conversiones contra el texto
real de `src/content/books`.

## Mediciones (21-12-2026)

- `dist/api`: de 8,1 MB a 14 MB al incluir las notas.
- 45 citas reales de 14 fechas: todas se interpretaron y ninguna abreviatura
  faltaba en la tabla. La fuente numera el salmo 147 a la manera hebrea
  (147,12-20), como espera la conversión. El 116 no salió en la muestra.
