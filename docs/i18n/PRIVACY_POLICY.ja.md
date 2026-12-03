# タイルプランナー Pro — プライバシーポリシー

**最終更新日:** 2026-12-03 · **パッケージ ID:** `app.tileplanner.pro`

> **言語:** [English](../../PRIVACY_POLICY.md) | [Español](PRIVACY_POLICY.es.md) | [Português (Brasil)](PRIVACY_POLICY.pt-BR.md) | [Français](PRIVACY_POLICY.fr.md) | [Deutsch](PRIVACY_POLICY.de.md) | [Italiano](PRIVACY_POLICY.it.md) | 日本語 | [한국어](PRIVACY_POLICY.ko.md) | [简体中文](PRIVACY_POLICY.zh-CN.md) | [हिन्दी](PRIVACY_POLICY.hi.md) | [Bahasa Indonesia](PRIVACY_POLICY.id.md) | [Türkçe](PRIVACY_POLICY.tr.md) | [العربية](PRIVACY_POLICY.ar.md)

## 1. アプリが保存する情報
計算機能自体はサーバー上に一切データを保持しません。タイル枚数、割り付け図、カット一覧、資材数量、PDF 割り付け図、保存案件はすべて端末内でローカル計算され、任意でログインして同期しない限り外部へ送信されません。

Play 版でアカウント（メール/パスワードまたは Google ログイン）を作成し同期を有効にした場合、本アプリ専用の隔離された Firebase データベース（`tile`）および認証テナント（`tile-planner-r1hsz`）に以下のみが保存されます：
- メールアドレスと設定した表示名
- 端末間で同期するための保存済みプロジェクト
- カスタマイズした仕入先単価データ

## 2. FOSS 版とオフライン利用
100% オープンソースの `foss` 版は完全にオフラインで動作し、ネットワーク通信、Firebase サービス、アナリティクス、サードパーティ製トラッカーを一切含みません。

## 3. 写真と AI 機能
- **端末内カメラ目地カウンター・カスタムタイル画像:** 写真は端末内のみにとどまります。
- **任意のクラウド AI（Play 版）:** AI 部屋計測、タイル識別、AI デザインスタジオ、施工イメージ生成、AI アドバイザーを使用する場合、その単発リクエストのプロンプトまたは縮小画像のみが応答生成のため Google Vertex AI に送信されます。アプリによる保持やモデル学習への利用は行われません。

## 4. 第三者への共有
データの販売や広告主・第三者トラッカーへの共有は一切ありません。広告および分析 SDK も含まれていません。

## 5. データの削除
保存したプロジェクトの削除や単価表のリセットはアプリ内からいつでも行えます。アカウントおよび同期されたクラウドデータを完全に削除するには、**設定 → アカウントとクラウド同期 → アカウント削除**（2段階確認と再認証）を開いてください。

## 6. お問い合わせ
ご質問や削除依頼: `support@maani-apps.firebaseapp.com`
