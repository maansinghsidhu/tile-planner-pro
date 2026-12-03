# Pianificatore Piastrelle Pro

> **Lingue:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | **Italiano** | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Un calcolatore per piastrelle che progetta la posa reale nello spazio invece di dividere semplicemente l'area.

- Web app: https://tile-planner.web.app
- Android: pacchetto `app.tileplanner.pro`

## Cosa fa

- **Posa reale, non semplice divisione.** Il motore posiziona ogni piastrella, calcola i tagli lungo i muri, recupera gli sfridi riutilizzabili e include la larghezza delle fughe.
- **Sei schemi di posa.** Dritto, sfalsato 1/2, sfalsato 1/3, sfalsato 1/4, spina di pesce e diagonale.
- **Materiali completi.** Adesivo in base alla spatola dentata, stucco, lastre cementizie, autolivellante, impermeabilizzazione e profili di finitura.
- **Tredici finiture procedurali** disegnate su canvas (marmo, calcare, ardesia, legno, diamantata, mattone, mosaico, esagono, terrazzo, cemento, scacchiera e tinta unita) o foto della tua piastrella.
- **Pianta 2D, vista 3D dalla porta e scheda di posa PDF** con distinta tagli e lista CSV.
- **Contafughe offline con fotocamera sul dispositivo**, oltre a IA e sincronizzazione cloud opzionali nell'edizione Play.
- **Guida prezzi con fonte e data**, personalizzabile con i prezzi del tuo fornitore.

## Compilazione e test

```bash
npm install
npm test            # test unitari (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # build web in dist/
```
