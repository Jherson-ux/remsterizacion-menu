# Pruebas y criterios de aceptación

## Resultados locales

Revisión del 2 de diciembre de 2026 desde el index.html de la raíz.

- `node tests/estatico.cjs` pasó. Comprueba
  rutas y capitalización bajo `/carta-virtual/`, catálogo, precios incluidos
  los tamaños de pizza, restauración del carrito, historial local, URL de
  WhatsApp y calendario en Colombia.
- `node tests/navegador.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"`
  pasó en Chrome con anchos efectivos de 484 y 1350 píxeles. Comprueba que
  no haya respuestas 404, que se combinen categoría y tema, que se respete
  el movimiento reducido y que funcionen favoritos, carrito, vista previa
  del pedido y tutorial. También detecta errores JavaScript y desbordamiento
  horizontal.

- La prueba de Chrome comprobó que la fila contiene solo categorías del catálogo y que «Ver todo el menú» quita el filtro sin perder la temática. Pasó con anchos efectivos de 484 y 1350 píxeles.

- Tras el rediseño, Chrome verificó la apertura y el cierre manual de la bienvenida, el registro de la sesión, la portada WebP y las categorías de texto. La prueba conjunta de Halloween y categoría pasó en ambos anchos.

- La revisión de Navidad en Chrome pasó a 484 y 1350 píxeles. Confirma que la bienvenida reaparece aunque exista la preferencia antigua, que se puede cerrar, que se cargan luces y adornos y que se respeta el movimiento reducido.

- Con `?tema=navidad&cat=1`, Chrome comprobó que al cerrar la bienvenida
  la carta vuelve arriba y que las 18 bombillas están dentro de la primera
  pantalla en móvil y escritorio.

- La bienvenida navideña adaptada pasó en Chrome en móvil y escritorio. Se verificaron la foto, la onda roja, las flores, las luces y el regreso a la parte superior de la carta.

- Tras ajustar el saludo navideño, pasaron la revisión de sintaxis del módulo y la prueba estática.

- La prueba estática pasó tras ajustar el reflejo del botón navideño.

- Chrome confirmó que el reflejo del botón cambia de posición y se repite indefinidamente con la bienvenida abierta en ambos tamaños de pantalla.

- La prueba estática pasó tras centrar el saludo navideño en tres líneas.

- Chrome verificó los fuegos visibles y el desvanecimiento con y sin movimiento reducido, el inicio del audio instrumental y los controles de pausa y reanudación dentro de Opciones.

- Chrome verificó que los fuegos dibujan estelas y chispas en el lienzo y que la música se habilita después de cerrar la bienvenida. Pasó en móvil y escritorio.

- Con el arreglo de campanillas, Chrome volvió a verificar que la música arranca después de la bienvenida y se puede pausar y reanudar.

- El arreglo de coro y cascabeles pasó las pruebas de Chrome en móvil y escritorio. Se verificaron el inicio después de los fuegos y los controles de pausa y reanudación.

- Chrome verificó la onda de la portada de la carta, las categorías doradas al seleccionarlas, las tarjetas crema y el flujo de pedido, en móvil y escritorio.

- Chrome verificó las dos especialidades al abrir la carta, el destacado de Salchipapas al filtrar, los precios de pizzas y el botón Agregar en móvil y escritorio.

- Chrome comprobó la guirnalda del catálogo y el acebo de las especialidades, junto con el flujo de pedido en móvil y escritorio.

- Chrome verificó las nuevas tarjetas con categoría y botón dorado y confirmó que se activa el audio de las campanas al agregar al carrito.

- Chrome confirmó el fondo caramelo de las tarjetas navideñas en ambos tamaños de pantalla.

- Chrome verificó el nuevo botón de Configuración, su paleta de Navidad, la apertura del panel, el cierre con Escape y el control de música en móvil y escritorio.

- Chrome verificó las luces del pie de página, los adornos del carrito y el flujo de pedido con la decoración extendida en móvil y escritorio.

- Chrome verificó la nieve en bucle por toda la carta, su variante de movimiento reducido y el control para ocultarla en móvil y escritorio.

## Pendiente antes de publicar

- Revisar visualmente en un teléfono real, navegar por todos los enlaces
  y probar las imágenes reales cuando estén disponibles.
- Abrir la integración de WhatsApp con un pedido de prueba y verificar
  número, importe, forma de entrega y texto. La prueba automatizada valida
  la URL y prepara el pedido sin enviar un mensaje.
- Repetir Lighthouse en la URL publicada y comparar con la medición local.
- En la URL de producción, verificar recursos, consola, tutorial y
  parámetros después del despliegue aprobado.

## Lighthouse local

Lighthouse 13.6.0 evaluó la carta bajo `/carta-virtual/` con la
configuración móvil predeterminada y el perfil de escritorio. Estas
puntuaciones corresponden a la última medición local.

| Perfil | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| --- | ---: | ---: | ---: | ---: |
| Móvil | 97 | 100 | 100 | 100 |
| Escritorio | 99 | 100 | 100 | 100 |

El servidor local de pruebas responde sin contenido a la consulta
`/robots.txt`, que se resuelve fuera del subdirectorio del proyecto. La
configuración de producción se comprueba después de publicar.

## 2026-12-13 — Música local de Navidad

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1` con anchos observados de 484 y 1350 px. Sin iframe, el control indicó pausa y reproducción manuales, pausa al ocultar la página o emitir `pagehide` y reanudación al recuperar la visibilidad. Los eventos se simularon en Chrome.

Como falta `assets/audio/jingle-bell-rock.mp3`, el servidor de pruebas respondió con audio WAV silencioso. No se verificó la canción real ni el bloqueo de pantalla en un teléfono.

### Verificación posterior con el MP3 real

Chrome sin interfaz reprodujo `/carta-virtual/assets/audio/jingle-bell-rock.mp3` (3 479 647 bytes, 144,92 s) al 25 % en anchos de 484 y 1350 px. Una comprobación temporal del elemento Audio registró avance de currentTime, readyState 4 y ningún error. Se verificó paused al alternar el control y simular ocultación, regreso y pagehide. La prueba permitió reproducción automática. No se evaluó la calidad auditiva ni un teléfono físico.

### 2026-12-13 — Control de música en el encabezado

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1`. A 320, 360, 390, 560, 701, 821 y 1366 px el botón midió al menos 44 × 44 px, sin solaparse con el estado ni con Configuración. Chrome detectó el botón o su icono en el punto de toque tras las transiciones. Se verificaron pausa y reproducción. Prueba con tamaños emulados, sin dispositivo físico.

### 2026-12-13 — Apertura y recarga de la bienvenida

Pasaron las pruebas estáticas y de Chrome bajo `/carta-virtual/?tema=navidad&cat=1`. Al abrir el diálogo ya estaban presentes la hoja de estilo y la decoración navideña. En una prueba temporal con 650 ms de demora del CSS y recarga sin caché, se observó la pantalla inicial con el diálogo cerrado antes de la bienvenida navideña (484 y 1350 px). Con 3500 ms de demora, la carta abrió la bienvenida normal y permitió entrar al catálogo sin aplicar después el tema tardío. Pruebas locales, sin medir el tiempo de descarga del host.

### 2026-12-13 — Fuegos artificiales con audio

El MP3 de 244 016 bytes duró 10,10 s al decodificarlo en Chrome. Se midieron máximos locales de amplitud en 2,91, 3,30, 3,66, 3,81 y 3,99 s. La secuencia normal comienza en 2,55 s y dura 2,12 s. La reducida comienza en 3,50 s y dura 1,04 s.

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1`. En ambos modos se observaron píxeles de chispas y el contexto de audio en ejecución a los 480 ms. Al entrar al menú el contexto del efecto estaba cerrado y la música seguía disponible. No se evaluó la mezcla de volumen en altavoces físicos.

### 2026-12-13 — Transición de fuegos a música

Pasaron las pruebas estáticas y de Chrome bajo `/carta-virtual/?tema=navidad&cat=1` (484 y 1350 px). A los 480 ms la canción seguía en pausa en el segundo cero. Antes de acabar los fuegos se observó avance de la canción con volumen entre 0 y 25 %. Al entrar al menú el volumen llegó al 25 % y el contexto del efecto estaba cerrado. La transición programada dura 350 ms en ambos modos. Chrome permitió la reproducción automática. Sin prueba auditiva en celular físico.

### 2026-12-13 — Secuencia completa y salto al menú

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1` a 484 y 1350 px. En movimiento normal y reducido se inició el MP3 desde cero sin recorte (10,10 s). A los 1,5 s había chispas y la canción seguía en pausa. Se observó avance de la canción durante el tramo final de los fuegos y volumen del 25 % al entrar al menú. La transición programada es de 350 ms.

En una prueba adicional al pulsar «Saltar al menú» a los 1,5 s, el contexto se cerró a los 1,46 y 1,47 s de audio, con la canción en reproducción y un único botón de música. Chrome permitió reproducción automática. No se probó en un teléfono físico.

### 2026-12-13 — Fuegos al 70 %

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1` a 484 y 1350 px. Se verificó la reproducción desde el inicio durante el 70 % del MP3 (unos 7,07 s), con chispas visibles y música navideña entrando durante el tramo final. El MP3 permanece completo.

### 2026-12-13 — Fuegos al 50 %

Pasaron las pruebas estáticas y de Chrome en `/carta-virtual/?tema=navidad&cat=1` a 484 y 1350 px. Se verificó la reproducción de la primera mitad del MP3 (unos 5,05 s), con chispas visibles y entrada gradual de la música antes de terminar los fuegos.

### 2026-12-13 — Guía interactiva y ayudas de primer uso

Pasaron las pruebas estáticas y de Chrome bajo `/carta-virtual/?tema=navidad&cat=1`. Se recorrieron las guías de 4 y 12 pasos a 360 × 740 y 1350 px de ancho. Se comprobaron el progreso, el retroceso, el resaltado de controles, los tamaños y sabores, el cálculo de propina de práctica ($12.000 + $2.000), la reapertura desde Configuración y la preferencia de ocultar la guía. Se compararon carrito, favoritos, categoría, búsqueda, URL y vista antes y después sin cambios. Se verificaron las ayudas para el primer producto, el carrito, el domicilio y la confirmación sin enviar mensajes. Se revisaron capturas móviles del inicio y de los pasos 4, 5, 6 y 10 durante el desarrollo.

En la primera ejecución de escritorio falló la comprobación del solapamiento entre fuegos y canción. La ejecución completa posterior pasó sin cambios en la reproducción ni en esa comprobación.

Una prueba adicional con `?tema=normal&cat=7` en modo claro a 320 × 568 y 820 × 600 verificó los 12 pasos, el gesto simulado, el cierre con Escape y la conservación de la categoría y del carrito. No se usó un teléfono físico.

### 2026-12-13 — Horario de atención de Bogotá

Se desactivó la apertura permanente. Pasaron las pruebas de los siete días con fechas simuladas en America/Bogota. Se verificaron el minuto previo y el instante de apertura y cierre, el cambio de día a medianoche, la próxima apertura y la prioridad del cierre manual.

En Chrome bajo `/carta-virtual/?tema=navidad&cat=1` (484 y 1350 px), el viernes a las 17:59 se anunció la apertura para ese mismo día a las 18:00. A las 18:00 se pudo preparar el pedido. A las 23:00 se bloqueó la confirmación y se indicó el sábado a las 17:00 sin vaciar el carrito. No se envió ningún mensaje.
