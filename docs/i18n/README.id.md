# Perencana Keramik Pro

> **Bahasa:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | **Bahasa Indonesia** | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Kalkulator keramik yang menyusun setiap keping di dalam ruangan, bukan sekadar membagi luas area.

- Aplikasi web: https://tile-planner.web.app
- Android: paket `app.tileplanner.pro`

## Fitur Utama

- **Denah nyata, bukan sekadar pembagian luas.** Mesin menghitung posisi setiap keping, potongan di tepi dinding, pemanfaatan sisa potongan, serta lebar garis nat.
- **Enam pola pasang.** Lurus (Grid), geser 1/2, geser 1/3, geser 1/4, herringbone, dan diagonal.
- **Kebutuhan material lengkap.** Semen perekat sesuai ukuran roskam, nat, papan semen, semen perata, membran kedap air, dan lis tepi.
- **Tiga belas motif prosedural** digambar langsung di kanvas (marmer, batu kapur, sabak, serat kayu, subway, bata, mozaik, heksagon, teraso, beton, catur, polos) atau foto keramik Anda sendiri.
- **Denah 2D, pratinjau pintu 3D, lembar kerja PDF, dan daftar belanja CSV.**
- **Penghitung nat kamera di perangkat** (100% gratis dan offline) serta sinkronisasi cloud & AI Studio opsional pada edisi Play.
- **Panduan harga lengkap dengan sumber dan tanggal**, dapat diubah ke harga toko lokal Anda.

## Build dan Pengujian

```bash
npm install
npm test            # pengujian unit (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # build web ke dist/
```
