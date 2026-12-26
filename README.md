# CIMAS

Juego móvil en formato vertical de escalada de precisión presa a presa por **14 cumbres emblemáticas de España y Europa**, pensado para partidas rápidas de 1–3 minutos con un solo dedo.

![Preview de CIMAS](docs/preview.webp)

## Mecánica principal

- **Arrastra y suelta** para saltar hacia la siguiente presa; **toca con buen ritmo** en el aire para agarrarte.
- **Resistencia**: se consume al quedar colgado y se recupera en repisas y pasos clave.
- **5 tipos de presa**: roca firme, roca suelta, hielo, repisa de descanso y fisura (*checkpoint*).
- **Grietas y desplomes**: 31 pasos clave repartidos en las 14 paredes que cierran laterales o el centro, con aviso instantáneo en el arco de salto (`×`), deflexión justa y bonificación de resistencia (`+10`) al superarlos.
- **Rutas ramificadas**: líneas cortas y arriesgadas frente a variantes largas y seguras.

## Las 14 cumbres

| España | Europa |
| :--- | :--- |
| Montserrat · Peñalara · Teide · Mulhacén · Pedraforca · Aneto · Naranjo de Bulnes | Ben Nevis · Etna · Triglav · Tre Cime di Lavaredo · Mont Blanc · Matterhorn · Eiger |

Cada montaña cuenta con silueta y paleta propia, tramos reales de altitud, mecánica característica, peligros ambientales, fauna local, coleccionables ocultos y animaciones curadas la primera vez que se explora o corona.

## Progresión y retención

- **Ascensión Diaria** con la misma ruta determinista para todos y tabla de tiempos.
- **Rachas** con 1 día perdonado, **3 misiones diarias**, **ligas semanales** y **Temporada 1**.
- **Colecciones** (postales, banderines, fauna, equipación, trajes), fantasmas de amigos y postales de cima o caída compartibles.
- **Refugio de Equipación 100 % cosmético** con probador alpino interactivo (sin *pay-to-win*, sin cajas de botín ni temporizadores de energía).

## Ejecución local

Requisitos: Node.js 20+.

```bash
npm install
npm run dev      # Servidor local en http://localhost:5173
npm run build    # Comprobación TypeScript + build de producción en dist/
npm run preview  # Vista previa de la build de producción
npm test         # Suite automatizada (Vitest)
```

## Stack y estructura

TypeScript + Vite + Canvas 2D + Web Audio procedural + Capacitor (`capacitor.config.ts`), sin dependencias pesadas de runtime.

```text
src/
├── core/        # Física, motor de escalada, colisiones con grietas y audio
├── mountains/   # Las 14 montañas con sus tramos, fauna, peligros y grietas
├── render/      # Renderizador 2D, arte de pared/grietas, animaciones y postales
├── retention/   # Ascensión diaria, misiones, ligas, temporada y fantasmas
├── economy/     # Tienda 100 % cosmética y probador alpino
└── ui/          # Interfaz móvil alpina y estilos
tests/           # Pruebas de física, motor, economía, cinemáticas, grietas y alcanzabilidad
```
