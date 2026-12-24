<p align="center"><img src="docs/img/icon.svg" width="72" height="72" alt=""></p>

<h1 align="center">TourDock</h1>

<p align="center"><b>初めて使う人に、画面の上で操作を順に案内するライブラリ</b></p>

<p align="center">
  <a href="https://monou-jp.github.io/tourdock/">デモ・マニュアル</a> ·
  <a href="examples/">サンプル</a> ·
  <a href="CHANGELOG.md">変更履歴</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/monou-jp/tourdock/actions/workflows/ci.yml"><img src="https://github.com/monou-jp/tourdock/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="依存ライブラリなし">
  <img src="https://img.shields.io/badge/gzip-~4.7KB-blue" alt="gzip 約4.7KB">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-BSD--3--Clause-blue" alt="BSD-3-Clause"></a>
</p>

新しいシステムを入れた日に、マニュアルを配らなくても使い始められるようにします。案内したい場所に説明を書くだけで、初めて開いた人にだけ、順番に光らせて説明します。

![表を案内しているところ](docs/img/step.png)

## こんなときに

- システムを入れた初日に、同じ質問を何度も受ける
- 分厚いマニュアルを配っても、読まれない
- 機能を追加したことに、気づいてもらえない
- たまにしか使わない人が、毎回やり方を忘れる

## 特徴

- ボタンや欄に、順番と説明を属性で書くだけ（JavaScript は不要）
- 初めての人にだけ自動で出し、2回目からは出さない
- 「使い方を見る」ボタンから、いつでも見直せる
- 権限がなくて表示されていないボタンは、自動で飛ばす
- スマホでも、吹き出しが画面からはみ出さない
- 保存名を変えると、全員にもう一度案内できる
- 1つのページに、機能ごとの案内を複数置ける
- 矢印キー・Esc キー・読み上げに対応。日本語と英語のボタン
- 見終わった記録の保存先を差し替えられる（サーバーに保存して端末をまたぐ、など）
- CSP（nonce・外部 CSS）に対応。説明は HTML として解釈しないので、XSS の心配がない
- 依存ライブラリなし、1ファイル（圧縮版 約11KB・gzip 約4.7KB）、型定義付き

## すぐに試す

```sh
git clone https://github.com/monou-jp/tourdock.git
cd tourdock
npm install
npm run serve
```

http://localhost:8080/ でマニュアルページ、http://localhost:8080/examples/ でサンプルが開きます。
`examples/` の HTML をブラウザで直接開いても動きます。

## 導入

### 1. ファイルを置く

[`dist/tourdock.min.js`](dist/tourdock.min.js) をダウンロードして、サイトの中に置きます（[Releases](https://github.com/monou-jp/tourdock/releases) からも取得できます）。

```html
<script src="tourdock.min.js" defer></script>
```

### 2. 案内したい場所に書く

```html
<button data-tourdock="1" data-tourdock-title="新しい記録"
        data-tourdock-text="ここから今日の記録を始めます。">新規作成</button>
<input  data-tourdock="2" data-tourdock-title="さがす"
        data-tourdock-text="名前の一部でも探せます。">
<button data-tourdock-start>使い方を見る</button>
```

これだけで、初めて開いた人に案内が出ます。もう一度試すときは、開発者ツールのコンソールで `TourDock.reset()` を実行してください。

### ほかの読み込み方

CDN（jsDelivr）:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/tourdock@1.1.0/dist/tourdock.min.js" defer></script>
```

npm（GitHub から）:

```sh
npm install github:monou-jp/tourdock
```

```js
import TourDock from 'tourdock';
```

> 業務システムや、外部に接続できない環境では、ファイルを置く方法を使ってください。

## 属性

| 属性 | 付ける場所 | 内容 |
|---|---|---|
| `data-tourdock` | 案内する要素 | 順番（数字） |
| `data-tourdock-title` | 案内する要素 | 見出し |
| `data-tourdock-text` | 案内する要素 | 説明文。改行もそのまま出る |
| `data-tourdock-side` | 案内する要素 | 吹き出しを優先して置く側（`top` `bottom` `left` `right`） |
| `data-tourdock-tour` | 案内する要素 | 案内の名前（1ページに複数の案内を置くとき） |
| `data-tourdock-start` | ボタン | 押すと案内を始める。値に名前を書くと、その案内を始める |
| `data-tourdock-key` | `<body>` | 見終わったことを覚える名前（既定はページの場所）。`v2` のように変えると、全員にもう一度出る |
| `data-tourdock-auto` | `<body>` | `once`（既定）/ `manual`（自動では出さない）/ `always`（毎回出す） |

名前を付けた案内（`data-tourdock-tour`）は自動では始まりません。

## JavaScript から使う

```js
TourDock.start({
  key: 'shift-v2',
  steps: [
    { title: 'ようこそ', text: '1分で使い方を説明します。' },               // target なしは画面中央
    { target: '#new', title: '新しい記録', text: 'ここから始めます。', side: 'right' }
  ],
  onEnd: (reason, index) => console.log(reason, index)                    // done / skip
});

TourDock.stop();                 // 閉じる
TourDock.next(); TourDock.prev(); TourDock.goTo(2);
TourDock.isActive(); TourDock.current();
TourDock.seen('shift-v2');       // 見終わっているか
TourDock.reset('shift-v2');      // 見終わった記録を消す（{ tour: '名前' } も可）
TourDock.resetAll();             // TourDock の記録をすべて消す
```

### 設定

`TourDock.start()` に渡すか、読み込む前に `window.TOURDOCK_CONFIG` に書くと、すべての案内に効きます。

| 設定 | 既定値 | 内容 |
|---|---|---|
| `steps` | 属性から作る | `[{ target, title, text, side }]`。`target` はセレクタか要素 |
| `key` | ページの場所 | 見終わったことを覚える名前 |
| `tour` | なし | `data-tourdock-tour` に対応する名前 |
| `auto` | `once` | `once` / `manual` / `always` |
| `side` | なし | 吹き出しを優先して置く側 |
| `padding` | `6` | 枠と対象の間のすき間（px） |
| `lang` | `<html lang>` | ボタンの言語（`ja` / `en`。`TourDock.labels` で足せる） |
| `next` `prev` `done` `skip` `title` | 言語に合わせる | ボタンの文言と、見出しがないときの見出し |
| `storage` | localStorage | `{ get(key), set(key, value), remove(key), clear?() }` |
| `css` | `true` | `false` にすると見た目を埋め込まない（`dist/tourdock.css` を読み込む） |
| `nonce` | なし | 埋め込む `<style>` に付ける CSP の nonce |
| `onStart` `onStep` `onEnd` | なし | `onStart(total)` / `onStep(index, step)` / `onEnd(reason, index)` |

### イベント

`document` に `tourdock:start`・`tourdock:step`・`tourdock:end` が届きます（`event.detail` に `tour` `index` `total` `reason` など）。

### 見た目

CSS 変数 `--tourdock-key` `--tourdock-key-fg` `--tourdock-ring` `--tourdock-shade` `--tourdock-bg` `--tourdock-fg` `--tourdock-radius` で変えられます。詳しくは[マニュアル](https://monou-jp.github.io/tourdock/#style)を見てください。

## 注意点

- 見終わったかどうかは、既定ではその端末のブラウザに保存します。別の端末やブラウザでは、もう一度出ます。端末をまたぎたいときは `storage` を差し替え、共有端末で人ごとに分けたいときは `key` に利用者 ID を含めてください。
- 1回の案内は5つ前後までがおすすめです。多いと途中で閉じられます。
- 複数のページにまたがる案内には対応していません。ページごとに分けてください。
- 案内の間は、後ろの画面を操作できません。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています（`<dialog>` を使います）。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## ファイル構成

```
src/            ソース（tourdock.js・tourdock.css・tourdock.d.ts）
dist/           配布用（npm run build で作る。CDN からもここを読む）
docs/           GitHub Pages（マニュアル・デモ）
examples/       サンプル
test/           テスト（node:test + jsdom）
scripts/        ビルドと、手元確認用のサーバー
```

## 開発

```sh
npm install
npm run build   # src/ → dist/ と docs/
npm test        # テスト（通常版と圧縮版の両方）
npm run check   # dist/ と docs/ が最新か
npm run serve   # http://localhost:8080/
```

開発には Node.js 22 以降が必要です（ライブラリそのものは Node.js を使いません）。詳しくは [CONTRIBUTING.md](CONTRIBUTING.md) を見てください。
セキュリティ上の問題は [SECURITY.md](SECURITY.md) に沿って、非公開で知らせてください。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
