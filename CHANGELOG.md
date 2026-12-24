# 変更履歴

このプロジェクトは [セマンティック バージョニング](https://semver.org/lang/ja/) に従います。

## [1.1.0] - 2026-12-24

### 追加

- 1つのページに複数の案内を置ける（`data-tourdock-tour`・`data-tourdock-start="名前"`・設定の `tour`）
- 吹き出しを優先して置く側を指定できる（`data-tourdock-side`・設定の `side`）
- `<html lang>` に合わせて、ボタンを英語にする。`TourDock.labels` で言語を足せる
- 見終わった記録の保存先を差し替えられる（設定の `storage`）
- CSP への対応（設定の `nonce`、`css: false` と `dist/tourdock.css`）
- `auto: 'always'`（毎回出す）
- `TourDock.goTo()`・`isActive()`・`current()`・`resetAll()`・`css`
- イベント `tourdock:start`・`tourdock:step`（`tourdock:end` に `tour` を追加）
- TypeScript の型定義（`dist/tourdock.d.ts`）
- サンプル集（`examples/`）、jsdom を使ったテスト、CI

### 直したこと

- Chrome で Esc を続けて押すと、ダイアログだけが閉じて、案内中のまま残ることがあった
- 「戻る」で、途中で消えた項目に戻ってしまうことがあった
- 最後の項目が途中で消えたとき、手前の項目で「終わる」にならなかった
- 正しくない CSS セレクタを `target` に渡すと、例外で止まっていた
- 対象が画面の外にあるとき、吹き出しが画面の外に出ることがあった
- 吹き出しが画面より高いとき、ボタンが押せなかった（吹き出しの中をスクロールできるようにした）
- 利用するサイトの `h2` などの見た目が、吹き出しに入り込んでいた
- `onStart` などの関数で例外が起きると、案内が中途半端な状態で止まっていた
- 案内の外で入力しているときの矢印キーを、横取りしないようにした
- 画面のスクロール中の位置合わせを、描画のたびに1回に減らした

### 変更

- ファイルの配置を変更（`src/` がソース、`dist/` が配布用）。v1.0.0 の CDN の URL（`@1.0.0/tourdock.min.js`）は、そのまま使えます
- 圧縮版が約7KB から約11KB（gzip 約4.7KB）になりました

## [1.0.0] - 2026-12-23

- 最初の公開

[1.1.0]: https://github.com/monou-jp/tourdock/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monou-jp/tourdock/releases/tag/v1.0.0
