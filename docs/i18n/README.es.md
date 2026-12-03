# Planificador de Azulejos Pro

> **Idiomas:** [English](../../README.md) | **Español** | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Una calculadora de azulejos que replantea las piezas en el espacio en lugar de dividir simplemente el área.

- Aplicación web: https://tile-planner.web.app
- Android: paquete `app.tileplanner.pro`

## Qué hace

- **Replanteo real, no división simple.** El motor coloca cada azulejo, detecta qué piezas cortan las paredes, aprovecha recortes reutilizables y calcula la lechada exacta.
- **Seis patrones.** Alineado, matajunta 1/2, desplazado 1/3, desplazado 1/4, espiga (45°/90°) y diagonal.
- **Materiales completos.** Adhesivo según tamaño de llana dentada, lechada, placas base, autonivelante, impermeabilización y perfiles de remate.
- **Trece acabados procedurales** dibujados directamente en canvas (mármol, caliza, pizarra, madera, metro, ladrillo, mosaico, hexágono, terrazo, hormigón, damero y liso) o tu propia foto.
- **Planos 2D, vista 3D desde la puerta y hoja de replanteo PDF** con tabla de cortes y lista de compras CSV.
- **Contador de juntas con cámara en el dispositivo** (gratuito y 100 % sin conexión) más funciones opcionales de IA y sincronización en la nube en la edición Play.
- **Guía de precios con fuente y fecha**, editable con tus precios de proveedor.

## Compilación y pruebas

```bash
npm install
npm test            # pruebas unitarias (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # compilación web en dist/
```
