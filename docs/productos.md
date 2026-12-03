# Productos

Edita `data/productos.json` con un ID único, `nombre`, `descripcion`,
`precio` como número entero en pesos colombianos y un `categoria_id`
presente en `data/categorias.json`. Conserva los ID existentes para reconocer
carritos y favoritos previos. Usa `disponible: false` para ocultar el producto
del catálogo publicado. Las pizzas existentes conservan sus tamaños y sabores.

Para agregar una fotografía, optimízala como WebP o AVIF, guárdala en
`assets/img/productos/` y agrega su nombre en `imagen`, por ejemplo
`hamburguesa-especial.webp`. Usa minúsculas, dígitos y guiones. La carta
usa el emoji cuando falta la fotografía.

Usa `"destacado": true` para recomendar un plato en **Especialidades de la
casa**. Se muestran hasta dos platos disponibles al inicio y los que
corresponden al filtro de categoría.
