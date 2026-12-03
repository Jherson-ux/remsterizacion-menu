# Arquitectura

El navegador carga el documento HTML, las hojas de estilo y los scripts en el
orden de la cabecera. `main.js` inicia el catálogo, el carrito, el tutorial y
la configuración comercial. La página se sirve como archivos estáticos. El
gestor de temporadas importa únicamente el módulo de partículas activo.

`data/` contiene el catálogo público. `config/comercio.json` contiene el
número público de WhatsApp, métodos de pago, zona horaria y horarios. Las
horas se expresan en minutos desde medianoche y las etiquetas son el texto
que ve el cliente. `siempreAbierto` conserva el ajuste que usaba la carta.
Puede desactivarse para aplicar el horario en Colombia. El cierre manual
solo se recuerda en el navegador que lo habilita.

El almacenamiento local conserva el carrito, favoritos, preferencias,
tutorial e historial. El historial guarda fecha, productos y total de hasta
cinco pedidos preparados. Nombre, teléfono y dirección se usan al construir
el mensaje de WhatsApp y no forman parte del historial. El panel local y sus
datos permanecen en el navegador.
