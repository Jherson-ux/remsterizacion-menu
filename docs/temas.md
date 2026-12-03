# Temas

Agrega un identificador en minúsculas a `config/temas.json`. Especifica
`nombre`, `inicio`, `fin`, `css` y `animacion`. Define colores mediante
`--season-accent` y las variables de portada `--hero-veil`, `--hero-ink` y
`--hero-ornament` en una regla `[data-season="identificador"]`
y exporta un arreglo `particles` desde el módulo ES correspondiente.

Las fechas fijas usan `MM-DD`. Para el final variable indica `mes`,
`diaSemana` (0 para domingo) y `ocurrencia`. Los extremos son inclusivos y
los intervalos pueden cruzar de diciembre a enero. El orden del JSON da
prioridad a Velitas y Año Nuevo sobre Navidad. La fecha se calcula en
`America/Bogota`.

Prueba con `?tema=identificador&cat=1` y `?tema=normal`. Comprueba la
legibilidad en ambos modos de color y el comportamiento con movimiento reducido.

La bienvenida aparece cada vez que se carga la carta. Se cierra con el
botón o con Escape. Navidad agrega guirnaldas, adornos y nieve desde
su propio módulo. Con movimiento reducido se mantienen las luces y
los adornos estáticos.
