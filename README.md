# La Gran Familia

Cinco juegos de Navidad en vivo: el iPad es la pantalla grande y cada quien juega desde su teléfono.

**Jugar:** https://alvarocasado.github.io/la-gran-familia/

1. Abre el enlace en el iPad.
2. Cada persona escanea el código QR y escribe su nombre.
3. Elige un juego en el iPad.

Los teléfonos se conectan directamente al iPad por WebRTC. [PeerJS](https://peerjs.com) solo los presenta, y nada se guarda en un servidor.

- `common.js`: textos, dibujos y utilidades
- `host.js`: la pantalla grande, con todo el estado de los juegos
- `phone.js`: el mando de cada teléfono
