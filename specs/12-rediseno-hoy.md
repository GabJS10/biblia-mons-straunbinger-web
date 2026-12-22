# 12 — Rediseño "Hoy" y color litúrgico

**Diseño aprobado:** lienzo "Biblia Straubinger: rediseño", página "App completa"
(https://claude.ai/artifact/DLyNSvktydZmFCjm21RcyZ). Se mantienen las tipografías
y los colores que ya tenía el sitio.

## Primera parte

- **Menú** (`SiteNav`): barra superior en pantallas anchas, inferior fija en móvil.
  Sustituye a los botones flotantes de tema y cuenta.
- **Portada:** la fecha, los siete días alrededor de hoy y las lecturas del día.
- **Lector:** la nota se abre junto al texto (`NotePanel`), en un panel lateral o
  una hoja inferior. Anterior y siguiente quedan al final del capítulo.
- **Color litúrgico:** interruptor en la portada y en Ajustes, desactivado por defecto.

## Segunda parte

- **Biblia** (`/biblia/`): los 73 libros por grupos y, al elegir uno, sus capítulos.
  El ancla decide el libro (`/biblia/#lucas`), así que funciona sin JavaScript y con
  el botón Atrás. Sustituye a la ventana de libros, que iba en el HTML de cada página.
- **Ajustes** (`/ajustes/`): tema, color litúrgico, tamaño del texto y cuenta. Fuera
  del sitemap. Sustituye al botón de tema y al menú de cuenta.
- **Guardado:** filtros por colección y por libro, de 30 en 30.
- **Liturgia:** la fecha, la semana (`WeekStrip`, compartida con la portada) y el
  índice al lado; las notas de cada lectura, plegadas y con el número de su versículo.
- **Introducciones, prólogo y 404** con el mismo aspecto.

## Color litúrgico

`lib/colorLiturgico.ts` lo calcula con la fecha del dispositivo, sin red. La Pascua
sale del algoritmo gregoriano; Ceniza, Ramos, Pentecostés, Trinidad, Corpus y
Sagrado Corazón cuelgan de ella, y el Adviento, de la Navidad.

| Color | Cuándo |
|---|---|
| Morado | Adviento y Cuaresma |
| Dorado (el acento de siempre) | Navidad, Pascua y solemnidades, en lugar del blanco |
| Verde | Tiempo Ordinario |
| Rojo | Ramos, Viernes Santo, Pentecostés, San Pedro y San Pablo |
| Rosa | Gaudete y Laetare |

Solemnidades: Inmaculada, San José, Anunciación, Trinidad, Corpus, Sagrado Corazón,
San Juan Bautista, San Pedro y San Pablo, Asunción, Todos los Santos y Cristo Rey.
En domingo de Adviento o Cuaresma pasan al lunes; San José en Semana Santa, al
sábado anterior a Ramos.

- Se guarda en `localStorage.liturgicalColor` ("1" o "0"), por dispositivo.
- Manda la fecha de hoy, aunque se miren las lecturas de otro día.
- `Layout` incrusta la función en el `<head>` y pone `data-color` antes del primer
  pintado, como el tema. `themes.css` define un `--accent` por color y tema.

**Límites:** no hay memorias, fiestas de santos ni calendarios de cada país. El
Corpus va siempre en domingo, aunque algunos países lo celebran el jueves. En España
la Inmaculada se celebra el día 8 aunque caiga en domingo.

## Decisiones

- Las notas siguen en el HTML, ocultas con la clase `js` de `<html>`, para los
  buscadores y para quien no tenga JavaScript. `#footnote-N` abre su nota.
- `getBookCatalog` se calcula una vez por build: de 4 min 35 s a 16 s.

- El aviso de inicio de sesión fallido (`?error=`) vive en `authState`: sale en las
  páginas que usan la sesión, que son las que inician el login.

## Pruebas

`pnpm test` cubre los límites de cada tiempo, la Pascua en seis años conocidos, las
solemnidades y sus traslados, y que la función pueda incrustarse.
