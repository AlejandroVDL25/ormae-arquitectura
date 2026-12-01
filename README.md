# ORMAE Arquitectura: guía de actualización del sitio

Sitio estático (HTML, CSS y JavaScript sin dependencias de compilación). Se puede publicar tal cual en cualquier hosting estático (Netlify, Vercel, GitHub Pages, Hostinger, etc.).

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Portada: Inicio, Proyectos, Servicios, Estudio y Contacto |
| `proyecto.html` | Plantilla de detalle; muestra el proyecto indicado en `?p=<slug>` |
| `data/proyectos.js` | **Único archivo que hay que editar** para textos de estudio, alcances, correo, redes, foto de portada y proyectos |
| `css/tokens.css` | Colores del tema oscuro, tipografías (Jost 300 y 600 para títulos, Geist para texto) y escalas |
| `css/site.css` | Estilos base: botones, portada en video, monograma, página de proyecto |
| `css/cine.css` | Capa cinematográfica: píldora de navegación, menú, cursor, revelados, grilla, servicios, índice, zona, preguntas y cierre |
| `js/site.js`, `js/proyecto.js` | Comportamiento (scroll suave, píldora, menú, filtros, servicios, índice, galería, visores) |
| `assets/brand/` | Logotipo, favicons y las cuatro capas del monograma (`capa-*.png`) que forman el 3D de la portada |
| `assets/proyectos/<slug>/` | Aquí van las imágenes de cada proyecto |

## Publicar un proyecto

1. Crea la carpeta `assets/proyectos/<slug>/` (ejemplo: `casa-metepec`).
2. Exporta cada foto en **WebP** sin recortar: `nombre.webp` (1440 a 2560 px en el lado largo, calidad 85), `nombre-1440.webp` (1440 px de ancho, si la grande es mayor) y `nombre-720.webp` (720 px de ancho). El navegador elige la adecuada según la pantalla (campo `srcset`).
   Las portadas actuales y las fotos de las tomas se ampliaron al doble con el modelo de superresolución EDSR, porque los originales de Instagram miden como máximo 1440 px. Cuando tengas los archivos originales de los renders, sustitúyelas por ellos.
3. En `data/proyectos.js`, copia la plantilla comentada, llénala y **borra los tres proyectos con `pendiente: true`**.
4. Indica en cada imagen su función con `rol`: `portada`, `vista general`, `exterior`, `interior`, `detalle` o `plano`, además de `ancho` y `alto` reales en píxeles (evita saltos de diseño) y un `alt` que describa lo que se ve.

Cualquier campo vacío no se muestra. Los filtros por tipo, ubicación y año aparecen solos cuando hay **cuatro proyectos o más** y al menos dos valores distintos en ese campo.

### Recorridos y rotación

- **Panorama 360°**: imagen equirectangular 2:1 (por ejemplo 6000 x 3000) en `panorama: { src, alt }`. Se explora arrastrando, con el dedo o con las flechas.
- **Secuencia de giro**: de 24 a 72 fotos consecutivas tomadas alrededor de una maqueta u objeto, mismo encuadre, en `secuencia: { alt, ancho, alto, frames: [...] }`. Se gira arrastrando, con las flechas o con el control deslizante.
- Con fotografías normales no se simula una rotación: solo hay una inclinación discreta al pasar el puntero (se desactiva en pantallas táctiles y con "reducir movimiento").

## Textos del despacho y servicios

En `window.SITIO` (`data/proyectos.js`):

- `estudio`: párrafos de la sección Estudio. El primero se muestra como entrada.
- `cita`: frase destacada en grande dentro de Estudio.
- `firma`: nombre bajo el texto.
- `etapas`: etapas reales del servicio, en orden, como `{ titulo, texto }`. Se muestran numeradas en Servicios solo si se llenan.
- `alcances`: lista corta de alcances del servicio. Se muestra solo si se llena.

La lista «Proyectos por tipo» de Servicios se arma sola con los tipos de los proyectos publicados, y cada tipo abre el portafolio ya filtrado.

## Tomas de render del hero

Después de la intro del logotipo y del recorrido, el hero encadena las tomas de `SITIO.tomas` (`data/proyectos.js`) con un fundido cruzado y un leve empuje de cámara. Un índice de marcas finas, junto al botón de pausa, permite saltar a cualquier toma, y un rótulo enlaza al proyecto de cada render.

- Archivos en `assets/video/tomas/`: `id.webm`, `id.mp4`, `id.jpg` (horizontal 16:9) y `id-v.webm`, `id-v.mp4`, `id-v.jpg` (vertical 9:16, para celular).
- Duración de 8 a 10 s, sin audio, un fotograma clave por segundo, menos de 2,5 MB la horizontal y 1,5 MB la vertical.
- `conceptual: true` muestra «Render conceptual», obligatorio para imágenes generadas con IA, que no son obra del despacho.
- Las tomas actuales se hicieron con movimiento de cámara sobre los renders de los proyectos publicados. Para sustituirlas por renders animados nuevos, usa `prompts/prompt-maestro-hero.md`.
- Deja `tomas: []` para usar solo el video principal.

## Diseño cinematográfico

La portada sigue `prompts/prompt-maestro-cinematografico.md` (copia local, no se publica):

- **Tema oscuro**: en `css/tokens.css`, `--color-paper` es el suelo negro y `--color-ink` el texto hueso. El terracota `--color-accent` se usa en rellenos y barras; `--color-accent-on-ink` es su versión clara para texto sobre negro.
- **Píldora inferior**: muestra el número y el nombre de la sección (atributo `data-section` de cada sección), un botón de llamada y el menú.
- **Scroll suave** con Lenis 1.3.4 (jsDelivr), solo con ratón o trackpad. Si no carga o se pide reducir movimiento, el sitio funciona igual con el scroll del navegador.
- **Servicios**: una pestaña por tipo de proyecto publicado; avanza sola cada 6 s y tiene botón de pausa.
- **Índice**: lista de proyectos con miniatura que sigue al cursor. Si dos o más proyectos tienen `estado` ("en proceso" o "terminado"), aparece el filtro por estado; `avance` (0 a 100) dibuja la barra de obra.
- **Secciones que aparecen solas al llenarse** en `window.SITIO`: `resenas` (reseñas reales con permiso), `preguntas` (con la respuesta del despacho), `direccion` (mapa en Zona) y `whatsapp` (enlace en menú y pie, solo si se confirma que el número tiene WhatsApp).
- Con "reducir movimiento" no hay scroll suave, cursor, parallax, cinta en movimiento ni avance automático.

## Video de la portada

La portada usa `assets/video/portada.webm` y `portada.mp4` en 1920×1080 para computadora, y `portada-720.webm` y `portada-720.mp4` para celular (con `portada-intro.jpg` y `portada-poster.jpg` a 1920 px como imágenes fijas). Se codificaron desde el original de Gemini (1280×720) escalado a 1080p con un afinado ligero. Los primeros 3,6 s son la intro del logotipo: se ven una vez y después el video repite solo el recorrido desde el segundo 4,2 (valores `INTRO_END` y `LOOP_FROM` en `js/site.js`). Para cambiar el video, reemplaza los archivos conservando los nombres; codifícalos con un fotograma clave por segundo para que el bucle salte sin cortes. Con "reducir movimiento" se muestra la imagen fija.

## Material pendiente

- **Fotografías de cada proyecto** (portada en horizontal 3:2 o 16:9, más vistas, interiores, detalles y planos).
- **Datos de cada proyecto**: nombre, tipo, ubicación, año, descripción, decisiones de diseño y créditos.
- **Foto protagonista** para la portada (horizontal, 2400 px o más).
- **Texto de presentación del despacho** (sección Estudio) y **alcances del servicio** (sección Servicios).
- **Nombre del despacho**, si se desea mostrar como texto junto al logotipo y en el título para buscadores.
- **Correo y redes**, si se quieren mostrar (no hay formulario de cotización porque no se entregó un correo de destino).
- **Preguntas frecuentes** con respuesta del despacho, **reseñas** reales, **dirección** para el mapa y confirmación de **WhatsApp**.
- **Estado y año** de cada proyecto (en proceso o terminado, y avance si está en obra).
- **Logotipo en vector** (SVG, AI o PDF): la versión actual se amplió desde un PNG de 150 px.
- **Dominio final**, para completar las etiquetas para compartir (`og:url`, imagen con dirección absoluta).

## Notas

- El enlace de llamada usa el número tal como se entregó: `tel:7293318801`. Para llamadas desde fuera de México conviene `tel:+527293318801`; cámbialo solo si lo autorizas.
- Para probar localmente: `npx http-server -p 5510` en esta carpeta y abrir `http://localhost:5510` (el video necesita un servidor que acepte rangos de bytes).
