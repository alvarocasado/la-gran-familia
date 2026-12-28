# La Gran Familia

Ocho juegos de Navidad en vivo: el iPad es la pantalla grande y cada quien juega desde su teléfono.

**Jugar:** https://alvarocasado.github.io/la-gran-familia/

Hay dos modos:

- **Con código (página principal):** el iPad es el tablero. Cada teléfono escanea un QR una vez y calcula por su cuenta su cartón de tómbola, su secreto de la hallaca o su palabra de El impostor. No hay conexión entre teléfonos.
- **En vivo (`/vivo/`):** los ocho juegos desde el teléfono, conectados al iPad por WebRTC. [PeerJS](https://peerjs.com) solo los presenta, y nada se guarda en un servidor.

**En el iPad como app:** en Safari, Compartir → *Añadir a pantalla de inicio*. Se abre a pantalla completa, sin la barra de Safari, y el modo con código sigue funcionando sin wifi una vez abierto con conexión (el modo en vivo necesita internet).

Del 26 de diciembre al 1 de enero, el menú muestra también **Las campanadas**: cuenta atrás hasta la medianoche de Año Nuevo (con la hora del iPad), cuatro cuartos y doce campanadas, una por uva.

## Archivos

- `index.html`: el modo con código completo
- `shared.js`: palabras, categorías, sonidos y utilidades que usan los dos modos
- `arbol.js`: Salva el árbol (motor, dibujos y joystick), lo usan los dos modos
- `sw.js` y `manifest.webmanifest`: la app de pantalla de inicio y el modo sin wifi
- `vivo/common.js`, `vivo/host.js`, `vivo/phone.js`: utilidades del modo en vivo, pantalla grande y mando

## Pruebas

`node --test` (Node 18 o más nuevo, sin instalar nada): el motor de Salva el árbol, el reparto de La última hallaca y los turnos de El impostor.
