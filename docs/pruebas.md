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
