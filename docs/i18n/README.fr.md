# Planificateur Carrelage Pro

> **Langues :** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | **Français** | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Un calculateur de carrelage qui réalise un véritable calepinage plutôt qu'une simple division de surface.

- Application web : https://tile-planner.web.app
- Android : identifiant `app.tileplanner.pro`

## Fonctionnalités

- **Calepinage réel carreau par carreau.** Le moteur pose chaque carreau, calcule les coupes en périphérie, réutilise les chutes et déduit les joints.
- **Six poses.** Pose droite, décalée 1/2, 1/3, 1/4, bâtons rompus et diagonale.
- **Besoins en matériaux complets.** Mortier-colle selon le peigne, mortier de joint, panneaux ciment, ragréage, étanchéité et profilés de finition.
- **Treize textures procédurales** générées sans fichiers externes (marbre, calcaire, ardoise, bois, métro, brique, mosaïque, hexagone, terrazzo, béton, damier et uni) ou votre propre photo.
- **Plan 2D, perspective 3D et fiche de pose PDF** avec tableau des coupes et liste CSV.
- **Compteur de joints par caméra hors ligne** sur l'appareil, ainsi que des outils IA et cloud optionnels dans l'édition Play.
- **Guide des prix daté et sourcé**, personnalisable avec vos tarifs fournisseurs.

## Compilation et tests

```bash
npm install
npm test            # tests unitaires (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # build web dans dist/
```
