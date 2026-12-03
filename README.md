# El Cuñao

Carta virtual de comidas rápidas con búsqueda, categorías, favoritos,
carrito y preparación de pedidos por WhatsApp. El frontend usa HTML, CSS,
JavaScript y JSON y puede servirse directamente desde GitHub Pages.

## Vista local

Abre la carpeta en VS Code y sírvela mediante un visor HTTP estático.
Abre `index.html` desde la raíz. La vista requiere HTTP para poder
leer el catálogo y cargar los módulos de temporada.

## Estructura

- `assets/img/` contiene los recursos visuales.
- `css/` reúne la base, componentes, diseño adaptable y temas.
- `js/` inicia el menú y gestiona catálogo, carrito, tutorial y temas.
- `data/` contiene productos, categorías y precios.
- `config/` controla la operación comercial y el calendario.

## Mantenimiento

- [Arquitectura y almacenamiento](docs/arquitectura.md)
- [Añadir temas](docs/temas.md)
- [Actualizar productos, fotos y precios](docs/productos.md)
- [Verificación y publicación](docs/despliegue.md)
- [Pruebas y criterios de aceptación](docs/pruebas.md)
