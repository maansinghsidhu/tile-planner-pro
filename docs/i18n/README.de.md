# Fliesenplaner Pro

> **Sprachen:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | **Deutsch** | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Ein Fliesenrechner, der jede Fliese real im Raum verlegt, statt nur die Fläche durch die Fliesengröße zu teilen.

- Web-App: https://tile-planner.web.app
- Android: Paket `app.tileplanner.pro`

## Funktionsumfang

- **Echte Verlegeplanung statt Flächenformel.** Die Engine platziert jede Fliese, erkennt Wandschnitte, nutzt wiederverwendbare Reststücke und berechnet Fugen exakt mit.
- **Sechs Verlegemuster.** Kreuzfuge, Halbverband (1/2), Drittelverband (1/3), Viertelverband (1/4), Fischgrät und Diagonal.
- **Vollständiger Materialrechner.** Fliesenkleber nach Zahnkelle, Fugenmörtel, Bauplatten, Ausgleichsmasse, Abdichtung und Abschlussprofile.
- **Dreizehn prozedurale Fliesendesigns** direkt auf Canvas gezeichnet (Marmor, Kalkstein, Schiefer, Holz, Metro, Klinker, Mosaik, Sechseck, Terrazzo, Beton, Schachbrett, Uni) oder eigenes Fliesenfoto.
- **2D-Grundriss, 3D-Türperspektive und PDF-Verlegeplan** mit Zuschnittliste und CSV-Einkaufsliste.
- **Offline-Kamera-Fugenzähler auf dem Gerät** sowie optionale Cloud-KI und Synchronisierung in der Play-Edition.
- **Quellenbasierter Preisguide**, anpassbar an eigene Händlerpreise.

## Entwicklung & Tests

```bash
npm install
npm test            # Unit-Tests (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # Web-Build nach dist/
```
