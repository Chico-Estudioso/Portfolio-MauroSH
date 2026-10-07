# Diseño

Estilo: morado clarito dominante, con acentos verde neón y guiños tipo Joker.

## Paleta (ajustable)

Tema claro (por defecto):

| Rol                              | Color     |
| -------------------------------- | --------- |
| Fondo                            | `#E9E1F7` |
| Superficie                       | `#DCCFF5` |
| Morado principal                 | `#B79CFF` |
| Morado oscuro (texto/títulos)    | `#2A1B4D` |
| Verde neón (acento, CTAs, hover) | `#39FF14` |
| Verde Joker                      | `#7CFC00` |
| Magenta puntual (opcional)       | `#D946EF` |

El claro original (`#F3EEFF` / `#E6DAFF`) se oscureció un poco en la fase 2.5 para no cansar
la vista.

Tema oscuro (interruptor de la cabecera):

| Rol                         | Color     |
| --------------------------- | --------- |
| Fondo                       | `#17112B` |
| Superficie                  | `#241B42` |
| Chips y rellenos            | `#3D2E6B` |
| Bordes (≥ 3:1)              | `#7865B3` |
| Texto                       | `#ECE6FA` |
| Texto secundario            | `#C4B8E6` |
| Títulos                     | `#B79CFF` |
| Enlaces                     | `#C9B3FF` |
| Verde neón (botones/activo) | `#39FF14` |

Blog secreto (tema «joker»): el contraste de «has desbloqueado algo». Morado chillón y verde
Joker, los colores favoritos de Mauro.

| Rol                               | Color                 |
| --------------------------------- | --------------------- |
| Fondo                             | `#0E0220`             |
| Superficie / elevada              | `#1D0636` / `#2C0A52` |
| Morado chillón (bordes, rellenos) | `#A020F0`             |
| Morado claro (texto destacado)    | `#D29BFF`             |
| Texto / secundario                | `#F3E9FF` / `#D9C6F2` |
| Títulos y botones                 | `#39FF14`             |
| Enlaces                           | `#7CFC00`             |
| Corazones y rombos                | `#FF4FD8`             |
| Amarillo de los guiños pixel      | `#FFD23F`             |

Detalles del blog: fondo con remolino morado y verde que gira despacio y líneas de CRT, una carta
Joker propia en pixel art que gira en 3D con brillo holográfico, guiños pixel (pico, sombrero de
paja, rayo) y cartas un poco torcidas con el color de su palo. Todo es arte propio (nada del
arte de Balatro, Pokémon, Minecraft ni One Piece) y se queda quieto con
`prefers-reduced-motion`.

## Reglas

- El verde se usa poco (botones, enlaces activos, detalles del minijuego).
- Tipografía: titulares con carácter (tipo cómic/display), cuerpo muy legible.
- Detalles: cartas de baraja, sonrisas, patrones de rombos (guiño Joker) en el blog secreto.
- El blog secreto puede tener una versión más oscura con mucho más verde neón.
- Contraste AA: el verde neón sobre fondos claros no da contraste suficiente para texto;
  úsalo como relleno de botón con texto `#2A1B4D`, o como texto solo sobre fondos oscuros.
