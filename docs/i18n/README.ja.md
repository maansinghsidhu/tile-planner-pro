# タイルプランナー Pro

> **言語:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | **日本語** | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

面積を単純に割るのではなく、実際に1枚ずつタイルを割り付けて枚数を算出するタイル計算アプリです。

- Web アプリ: https://tile-planner.web.app
- Android: パッケージ `app.tileplanner.pro`

## 主な機能

- **実割り付け計算。** エンジンがすべてのタイルを配置し、壁際のカット、再利用可能な端材、目地幅まで含めて必要枚数を算出します。
- **6種類の貼り方パターン。** 通し目地、馬踏み（1/2）、1/3ずらし、1/4ずらし、ヘリンボーン、斜め貼り（45°）。
- **完全な資材積算。** コテサイズに応じた接着剤、目地材、セメントボード、レベリング材、防水材、見切り材を算出。
- **13種類のプロシージャルテクスチャ**（大理石、ライムストーン、スレート、木目、サブウェイ、レンガ、モザイク、ヘキサゴン、テラゾー、コンクリート、チェッカー、無地）または手持ちタイルの写真を使用可能。
- **2D平面図、3Dドア視点プレビュー、PDF割り付け図・CSV資材リスト出力**に対応。
- **オフライン対応の端末内カメラ目地カウント**に加え、Play 版では任意のクラウド同期と AI スタジオ／アドバイザーを利用可能。
- **出典・日付付きの単価ガイド**を搭載し、仕入先価格へのカスタマイズが可能。

## ビルドとテスト

```bash
npm install
npm test            # ユニットテスト (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # dist/ へ Web ビルド
```
