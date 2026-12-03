# Fayans Planlayıcı Pro

> **Diller:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | **Türkçe** | [العربية](README.ar.md)

Alanı basitçe bölmek yerine her karoyu oda içine gerçekten yerleştirerek hesaplayan fayans planlayıcı.

- Web uygulaması: https://tile-planner.web.app
- Android: paket `app.tileplanner.pro`

## Neler Yapar

- **Basit bölme değil gerçek döşeme planı.** Motor her karoyu yerleştirir, duvar kesimlerini belirler, kullanılabilir artıkları değerlendirir ve derz payını dahil eder.
- **Altı döşeme deseni.** Düz, yarım şaşırtmalı (1/2), 1/3 şaşırtmalı, 1/4 şaşırtmalı, balıksırtı ve diyagonal.
- **Eksiksiz malzeme hesabı.** Dişli mala seçimine göre yapıştırıcı, derz dolgu, çimento levha, tesviye şapı, su yalıtımı ve kenar profilleri.
- **On üç prosedürel karo dokusu** (mermer, kireçtaşı, arduvaz, ahşap, metro, tuğla, mozaik, altıgen, terazzo, beton, dama, düz) veya kendi fayans fotoğrafınız.
- **2B plan, kapıdan 3B görünüm, PDF döşeme paftası ve CSV alışveriş listesi.**
- **Cihaz içi çevrimdışı kamera derz sayacı** (%100 ücretsiz ve çevrimdışı), ayrıca Play sürümünde isteğe bağlı bulut eşitleme ve YZ araçları.
- **Kaynaklı ve tarihli fiyat rehberi**, yerel tedarikçi fiyatlarıyla düzenlenebilir.

## Derleme ve Testler

```bash
npm install
npm test            # birim testleri (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # dist/ web derlemesi
```
