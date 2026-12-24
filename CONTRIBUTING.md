# 開発に参加する

不具合の報告・要望・プルリクエストを歓迎します。

## 不具合の報告・要望

[Issues](https://github.com/monou-jp/tourdock/issues) から、テンプレートに沿って書いてください。
再現できる最小の HTML があると、早く直せます。

セキュリティ上の問題は Issues に書かず、[SECURITY.md](SECURITY.md) に沿って知らせてください。

## 手元で動かす

Node.js 22 以降が必要です。

```sh
npm install
npm run build   # src/ → dist/ と docs/ を作る
npm test        # テスト
npm run serve   # http://localhost:8080/ と /examples/
```

## ファイル構成

| 場所 | 内容 |
|---|---|
| `src/tourdock.js` | ソース。`__VERSION__` と `'__CSS__'` はビルド時に置き換わる |
| `src/tourdock.css` | 見た目。ビルド時に圧縮して JS に埋め込む |
| `src/tourdock.d.ts` | 型定義 |
| `dist/` | 配布用。**直接編集しない**（`npm run build` で作る） |
| `docs/` | GitHub Pages。`docs/tourdock*.js` と `docs/tourdock.css` はビルドで写す |
| `examples/` | サンプル |
| `test/` | `node:test` と jsdom を使ったテスト |
| `scripts/` | ビルドと、手元確認用のサーバー |

## プルリクエストの前に

1. `src/` を直したら `npm run build` を実行し、`dist/` と `docs/` の変更もコミットしてください（CI で `npm run check` が確かめます）。
2. `npm test` が通ることを確かめてください。動きを変えたときは、テストを足してください。
3. 画面の見た目に関わる変更は、`npm run serve` でサンプルを開き、パソコンとスマホの幅で確かめてください。
4. 利用者向けの変更は、`CHANGELOG.md` の先頭に書いてください。

## 方針

- 依存ライブラリは増やしません。1ファイルで動くことを大切にします。
- 見出しや説明は `textContent` で入れ、HTML として解釈しません。
- 古いブラウザ向けの書き方（`var` など）は、配布ファイルの互換性のために残しています。
- 説明の文は、短く・やさしい言葉で書きます。

## リリース（管理者向け）

1. `package.json` の `version` を上げ、`npm run build` と `npm test`
2. `CHANGELOG.md` に日付を書く
3. README とマニュアルの CDN の URL の版を合わせる
4. コミットして `git tag vX.Y.Z` と `git push --tags`（GitHub Actions が Release を作り、`dist/` を添付します）
