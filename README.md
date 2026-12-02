# SN Solutions · web

Web estática de varias páginas para SN Solutions (SAY NOW SOLUTIONS SL), una empresa de property y facility management en Madrid. Sustituye a la web WordPress de una sola página. El objetivo es que sea bonita y, sobre todo, que **capte contactos desde Google**.

Los datos, la propuesta aprobada y el análisis de la referencia están en `research/BRIEF.md`.

## Ver en local

```sh
python3 tools/build.py              # genera public/ desde src/
cd public && python3 -m http.server 8795
```

Abrir http://localhost:8795. En local el formulario no encuentra `/api/lead` y sale por WhatsApp, que es el comportamiento de reserva.

## Cómo está hecho

- `src/config.json`: teléfono, WhatsApp, email, dirección, CIF y redes. **Cambiar aquí** y volver a generar.
- `src/layout.html`: lo común a todas las páginas (cabecera, menú, pie, menú en pastilla, barra móvil e iconos).
- `src/partials/`: trozos reutilizables (hero, formulario, calculadora, proceso, oficios y otros servicios).
- `src/pages/*.html`: cada página empieza con un bloque `<!--meta {...}-->` que lleva:
  - el título y la descripción
  - las preguntas frecuentes, de las que sale también el JSON-LD `FAQPage`
  - el servicio (JSON-LD `Service`)
  - la miga de pan (JSON-LD `BreadcrumbList`)
- `tools/build.py`: genera `public/` (cada página en `carpeta/index.html`), `sitemap.xml` y `robots.txt`. Solo usa la biblioteca estándar de Python.
- `public/assets/css/style.css` y `public/assets/js/app.js`: se editan directamente, no se generan. Al cambiarlos, sube el `?v=` en `src/layout.html` y regenera.
- `api/lead.js`: Vercel Function que manda cada solicitud por email con Resend.
- `tools/build_images.sh`: convierte las fotos de `source-assets/` a WebP en 640, 1280 y 1920 px.
- `tools/logo_vector.py`: vectoriza el logo desde la captura del avatar de Instagram.
- `tools/make_icons.py`: hace los favicons, el `logo-sn.png` y la imagen para redes.

## Páginas (una URL por servicio, como se prometió en la propuesta)

| URL | Para quién | Palabra clave principal |
|---|---|---|
| `/` | todos | gestión de alquileres y mantenimiento de inmuebles en Madrid |
| `/gestion-alquileres-madrid/` | particulares | gestión de alquileres Madrid (7 %) |
| `/facility-management-madrid/` | empresas | facility management / mantenimiento de edificios Madrid |
| `/reformas-madrid/` | todos | reformas Madrid (servicio complementario) |
| `/busqueda-inquilinos-madrid/` | particulares | búsqueda de inquilinos Madrid (servicio complementario) |
| `/sobre-nosotros/` · `/contacto/` | | |
| `/gracias/` | | página de confirmación, en noindex (para medir conversiones) |
| `/aviso-legal/` · `/privacidad/` · `/cookies/` | | en noindex |

La estructura sigue el diagrama del cliente (`~/Downloads/SN_Solutions.pdf`):
- Particulares → property management
- Empresas → facility management (preventivo y correctivo)
- Servicios complementarios: reformas y búsqueda de inquilino

Due diligence y venta del inmueble salían en la web antigua, pero no en el diagrama, así que se han quitado.

## Estilo (referencia: sophiqproperties.com)

- **Tipografía**:
  - Inter Tight, que sustituye a Suisse Int'l (la de la referencia, de pago)
  - Instrument Serif para los nombres de servicio y las frases destacadas. Encaja con la referencia y con los subtítulos en itálica serif del Instagram del cliente.
  - Todas van servidas desde nuestro dominio.
- **Colores**: el usuario no quiere azul con negro. Por eso:
  - el **azul del logo** `#134F7B` va en el texto principal, los titulares, los botones y los bloques de color (no hay bloques negros)
  - los textos secundarios van en **grises** (`#5E6167` y `#8A8C90`)
  - los fondos son hueso `#F4F2EE` y blanco roto `#FAFAF8`
  - el hover de los botones es un azul más oscuro, `#0E3E62`
  - los degradados sobre las fotos llevan tinte azul
- **Recursos adaptados de la referencia**:
  - **Portada**: la foto se encoge al hacer scroll hasta quedar como una ventana dentro del titular («Gestionamos [foto] espacios») y las palabras se recolocan sobre el hueso. Después aparece «Aportamos soluciones», el lema del diagrama del cliente. El texto blanco está dentro del recorte de la foto y el oscuro debajo, así que cambia de color justo en el borde.
  - Tarjetas de servicio al estilo de las de propiedad: nombre en serif, rejilla de datos con iconos y precio. Sin etiquetas encima de las fotos.
  - «Cero preocupaciones», el lema del Instagram: imagen que crece hasta el borde con la **calculadora del 7 %** centrada encima.
  - Galería de reformas en dos columnas con parallax; el nombre va debajo de cada foto.
- **Propio, para no calcar la referencia** (revisión del 2026-11-30):
  - «Cuidamos tu inmueble como si fuera nuestro»: las fotos de oficios llegan desde el fondo con desenfoque (como en la referencia), pero acaban ordenadas en un mosaico de 6 + 5 alrededor del título, que no se desenfoca (`layoutDepth` y `depthTick` en `app.js`). Luego las cifras que cuentan. El cierre azul con letras enormes se ha quitado.
  - Procesos (`partials/proceso.html`, genérico: recibe `titulo`, `texto` opcional y `p1..p4` palabra, `f1..f4` foto y `t1..t4` texto de cada paso; lo usan la portada, facility, sobre nosotros, gestión de alquileres, reformas e inquilinos). `layoutProc()` ajusta la letra a la palabra más larga de cada bloque. título y texto centrados arriba, y debajo los 4 pasos como palabras grandes (siempre más pequeñas que el título); la activa se pone en azul, abre su foto en la línea y muestra su texto. En móvil y con movimiento reducido, lista estática.
  - Formulario por pasos al estilo del onboarding de preply.com (`partials/contacto.html`), limpio: filas blancas con borde fino, esquinas de 6 px, se elevan al pasar el ratón y la elegida lleva un check. El contenido va agrupado y centrado en el alto, con «← Atrás» junto a «Continuar». A la izquierda, una foto que cambia según el servicio elegido. A la derecha: qué necesitas (filas que avanzan solas, sin opción marcada salvo que llegue `?servicio=` en la URL) → datos del inmueble (se salta con «Es otra cosa») → contacto → mensaje y privacidad, con flecha para volver. Sin JS se ve entero y funciona igual.
  - Las filas de pasos de las páginas de servicio ya no tienen la línea que se rellenaba.
  - Pastilla de navegación abajo en el centro, propia: cristal esmerilado con el logo, una lente de cristal que sigue al enlace señalado y el botón «Presupuesto». Se vuelve translúcida sobre los bloques oscuros y se esconde encima del formulario. Botón redondo de WhatsApp.
- **Iconos**: Phosphor Icons, peso Light (licencia MIT), en el sprite `src/partials/icons.html` con los mismos ids `i-*` de antes. Se descargaron de `@phosphor-icons/core@2.1.1`.
- **Hero**: en la portada solo el H1 pequeño y las palabras grandes (sin bloque a la derecha ni indicador de scroll). En las interiores, foto oscurecida para que se lea el texto y H1 que entra por líneas.
- **Cabeceras de sección** en tres formatos que se alternan para no repetir: partida (`.sec-head`), centrada (`.sec-head.is-c`) y apilada a la izquierda (`.sec-head.is-l`).
- **Panel de presupuesto** (referencia: nicolaskayser.com, 2026-11-30): los CTA con `data-lead` abren una tarjeta flotante abajo a la derecha en vez de bajar al formulario. Se abre desde la esquina con un pequeño rebote; en móvil es una hoja que sube desde abajo.
  - Usa el mismo formulario que el final de cada página (`partials/form.html`, que comparten `contacto.html` y `drawer.html`).
  - Barra de progreso por segmentos y pasos que entran deslizando según la dirección.
  - Con `data-lead="propietarios"` (la calculadora) llega con el servicio marcado y empieza en el paso 2. El resto se abre sin opción marcada.
  - Bloquea el scroll de la página, se cierra con Esc, con la X o pulsando fuera, y el foco no sale del panel. Sin JS, los CTA siguen yendo a `#hablemos` o `/contacto/`.
  - El formulario del final de página se mantiene, como en la referencia.
  - Ese formulario de la página, al cambiar de paso, pasa con suavidad del alto del paso anterior al del nuevo (`morph` en `app.js`, 650 ms). Como va centrado en su columna, todo el bloque se recoloca sin saltos.
- **Facility management** (referencia: nicolaskayser.com, 2026-12-01):
  - «Preventivo y correctivo, bajo el mismo control» es una tabla (`.sys`): cabecera partida con botón de presupuesto; una fila por tipo con el nombre en grande a la izquierda y 4 celdas con título y texto corto. Las celdas se tiñen en el hover, pero no son enlaces.
  - «Para quién trabajamos» son 3 tarjetas verticales con foto a sangre (`.aud`): título y texto arriba sobre un degradado azul, flecha abajo y zoom lento de la foto en el hover. Abren el panel de presupuesto con «empresas» marcado.
  - Los chips de oficios llevan `cursor:pointer`.
  - La tarjeta «Locales comerciales» usa de momento `fachada-madrid-esquina`. Hay que cambiarla por una foto de local o escaparate.
- **Movimiento** (afinado con nicolaskayser.com):
  - scroll suave con inercia en escritorio (propio, al estilo de Lenis; no actúa en táctil, con teclado ni con movimiento reducido)
  - transición entre páginas con View Transitions: fundido corto (cabecera, pastilla y WhatsApp se quedan quietos; Chrome, Edge y Safari 18.2+)
  - titulares de sección: cada palabra sube y se descubre, escalonado por líneas (`.lnr`)
  - textos y bloques: aparición hacia arriba con curva expo (`--expo`)
  - fotos de tarjetas, galería y bloques partidos: se acercan despacio al entrar (`.rv-img`)
  - hero interior: entrada inspirada en las fichas de sophiqproperties.com, pero sin recorte (2026-11-30). Sobre el azul oscuro, la foto entera aparece en miniatura en el centro, se para un instante y crece hasta llenar el hero (1,8 s; `phGrow`). Solo se anima `scale` de `.ph-media`, que lo mueve la GPU. La foto no lleva `filter`: el oscurecido va en el degradado. El parallax mueve la foto con `translate` directamente. El H1 entra por líneas y el texto con un leve desenfoque. En la primera visita de la sesión baja también la cabecera (`html.first-visit`)
  - botones y enlaces subrayados (`.link`, p. ej. «Ver todos los oficios»): el texto rueda hacia arriba y la flecha sale por la derecha y vuelve a entrar. El subrayado de `.link` se queda fijo: el efecto de que se borrara y volviera a crecer no gustó (2026-11-30)
  - hovers en tarjetas, características, enlaces, botones de línea, pie y opciones de contacto
  - FAQ que abre y cierra con suavidad
  - WhatsApp que aparece solo junto con la pastilla
  - con `prefers-reduced-motion` todo queda estático
- En móvil:
  - Barra fija con Llamar, WhatsApp y Presupuesto.
  - Menú a pantalla completa.
  - Hero de portada (`.hx`) y oficios (`.depth`) más cortos: 200svh y 230svh en vez de 250svh y 300svh, para no dejar tanto scroll vacío (2026-12-02).
  - Enlaces del pie, legales, miga de pan y `.link` con zona táctil de ~40px. En pantallas táctiles (`pointer:coarse`) el control de la calculadora es más alto y el tirador más grande, y no sale el destello gris al tocar.
  - Los pies de foto de los oficios se quedan en 9px: a 10px «Instalaciones» y «Climatización» se tocan.
- **Menú de la hamburguesa**:
  - logo y X en azul sobre el crema, también encima de un hero oscuro
  - al abrir, los títulos suben desde su máscara, escalonados
  - en el hover, el texto rueda, aparece una flecha y el resto de enlaces se apagan
  - la página actual lleva un punto
  - teléfono, WhatsApp y email también ruedan
- `.btn-line` pinta el relleno en `border-box`. Si no, queda una costura clara entre el borde y el fondo.
- Sin antetítulos, sin punto final en los titulares y sin numeraciones 01/02 (ver la memoria de feedback).

## Captación y medición

- Cada página de servicio tiene:
  - un botón en el hero y otro para llamar
  - un formulario al final con el servicio ya elegido
  - sus preguntas frecuentes
  - enlaces a los servicios relacionados
- **Formulario**:
  - Pide pocos campos y añade otros según el servicio: zona y renta, empresa y tipo de inmueble, o tipo de reforma y metros.
  - Lleva una trampa para bots y se puede preseleccionar con `?servicio=reformas` (o `propietarios`, `empresas`, `inquilinos`).
  - Al cargar la página hace un `GET /api/lead`.
  - Si el correo **está configurado**, envía la solicitud y lleva a `/gracias/`.
  - Si **no lo está**, abre WhatsApp con el mensaje ya redactado y lleva a `/gracias/?via=whatsapp`.
- **Eventos en `window.dataLayer`**, listos para GTM o GA4:
  - `formulario_inicio`
  - `formulario_envio`
  - `lead` (con `servicio` y `canal`)
  - `llamada`
  - `whatsapp`
  - `email`
  - `calculadora_uso`
  - `cta_*`
- **SEO**:
  - título y descripción por página
  - canonical
  - Open Graph con imagen de 1200×630
  - JSON-LD con `ProfessionalService` y `LocalBusiness` (dirección, CIF y redes), `Service`, `FAQPage` y `BreadcrumbList`
  - sitemap
  - un solo H1 por página
  - imágenes WebP responsive con lazy load
  - fuentes precargadas
  - sin dependencias de JavaScript de terceros
  - redirecciones 301 de las URL viejas de WordPress en `vercel.json`

## Imágenes (placeholders)

**Todas las fotos son de Unsplash** (licencia libre) y son provisionales: el cliente aún no ha mandado su material. Higgsfield tenía 0 créditos, así que no se generaron con IA. La lista de las 34 fotos con su ID de Unsplash está en `source-assets/unsplash-seleccion.txt`.

Cuando lleguen las fotos reales:
1. Ponerlas en `source-assets/fotos/` con el mismo nombre que el placeholder que sustituyen (por ejemplo `salon-luminoso.jpg`).
2. Ejecutar `sh tools/build_images.sh` y `python3 tools/build.py`.

Importante: la galería de reformas no puede presentar fotos de stock como si fueran obras de SN. Ahora mismo solo pone el **tipo** de reforma (Viviendas, Oficinas, Comunidades). En cuanto haya obras reales, cambiarlas por proyectos con zona y año.

## Pendientes (confirmar con el cliente)

1. **Teléfono único**: en la web vieja había cuatro (659 351 788, 620 025 478, 660 43 38 91 y 910 645 171). Ahora se usa el **910 64 51 71** para llamadas y el **660 43 38 91** para WhatsApp, **sin confirmar**. Se cambian en `src/config.json`.
2. **Envío de formularios**:
   - crear una cuenta de Resend
   - verificar el dominio snsolutions.es
   - poner `RESEND_API_KEY` (y, si se quiere, `LEAD_TO` y `LEAD_FROM`) en Vercel

   Mientras no esté, las solicitudes salen por WhatsApp.
3. **Tarifa del 7 %**: ¿lleva IVA aparte? ¿Hay mínimo mensual o permanencia? La web dice «7 % de la mensualidad» y que las condiciones se confirman por escrito.
4. **Facility management**: precio «por determinar» en el diagrama. La web dice «presupuesto a medida».
5. **Zonas** donde trabajan además de Madrid capital. Las preguntas frecuentes dicen «Madrid» y piden que pregunten si es otro punto de la Comunidad.
6. **Horario**: Google solo dice que abre a las 9:00. No se ha puesto en la web.
7. **Fotos reales**: equipo o socios con nombre (lo prometido en la propuesta), oficina, obras con antes y después, y edificios gestionados.
8. **Reseñas**: la ficha de Google tiene **0 reseñas** y no tiene teléfono. Hay que pedir reseñas a los clientes actuales y añadir el teléfono a la ficha. No se ha puesto ningún testimonio inventado.
9. **Logo vectorial original**: el actual está vectorizado desde el avatar de Instagram (527 px) y tiene algún borde blando.
10. **Analítica**:
    - Search Console (verificar el dominio y enviar `sitemap.xml`)
    - GA4 o GTM con banner de cookies (ahora la web no usa cookies)
11. **Dominio**: la web vieja sigue en snsolutions.es. Hay que conectarlo en Vercel cuando se apruebe.
12. **Blog o guías para propietarios** (fase 2): artículos tipo «cuánto cuesta gestionar un alquiler en Madrid» o «seguro de impago». Atraerían búsquedas informativas y aprovecharían los datos que ya publican en Instagram.
