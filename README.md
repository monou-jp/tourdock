# TourDock

**初めて使う人に、画面の上で操作を順に案内するライブラリ**

新しいシステムを入れた日に、マニュアルを配らなくても使い始められるようにします。案内したい場所に説明を書くだけで、順番に光らせて説明します。

![案内しているところ](docs/img/step.png)

## こんなときに

- システムを入れた初日に、同じ質問を何度も受ける
- 分厚いマニュアルを配っても、読まれない
- 機能を追加したことに、気づいてもらえない
- たまにしか使わない人が、毎回やり方を忘れる

## デモ・マニュアル

[https://monou-jp.github.io/tourdock/](https://monou-jp.github.io/tourdock/)

手元で確認する場合は、`docs/index.html` をブラウザで開いてください。

## 特徴

- ボタンや欄に、順番と説明を属性で書くだけ
- 初めての人にだけ自動で出し、2回目からは出さない
- 「使い方を見る」ボタンから、いつでも見直せる
- 権限がなくて表示されていないボタンは、自動で飛ばす
- スマホでも、吹き出しが画面からはみ出さない
- 機能を追加したら、保存名を変えて全員にもう一度案内できる
- 矢印キー・Escキー・読み上げに対応
- 依存ライブラリなし、1ファイル（圧縮版は約7KB）

## 使い方の流れ

![使い方の流れ](docs/img/flow.svg)

## 使い方

```html
<button data-tourdock="1" data-tourdock-title="新しい記録"
        data-tourdock-text="ここから今日の記録を始めます。">新規作成</button>
<input  data-tourdock="2" data-tourdock-title="さがす"
        data-tourdock-text="名前の一部でも探せます。">
<button data-tourdock-start>使い方を見る</button>

<script src="tourdock.js" defer></script>
```

圧縮版を使う場合は、`tourdock.min.js` に読み替えてください。

CDN から読み込む場合:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/tourdock@1.0.0/tourdock.min.js" defer></script>
```

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-tourdock` | なし | 案内する順番（数字） |
| `data-tourdock-title` | なし | 見出し |
| `data-tourdock-text` | なし | 説明文。改行もそのまま出る |
| `data-tourdock-start`（button） | なし | 押すと案内を始める |
| `data-tourdock-key`（body） | ページの場所 | 見終わったことを覚える名前。`v2` のように変えると、全員にもう一度出る |
| `data-tourdock-auto`（body） | `once` | `manual` にすると、自動では始めない |

## JavaScript から使う

```js
TourDock.start({
  key: 'shift-v2',
  steps: [
    { title: 'ようこそ', text: '1分で使い方を説明します。' },          // target なしは画面中央
    { target: '#new', title: '新しい記録', text: 'ここから始めます。' }
  ],
  onEnd: (why, step) => console.log(why, step)                       // done / skip
});
TourDock.stop(); TourDock.reset('shift-v2');
```

`window.TOURDOCK_CONFIG` で、ボタンの文言（`next` `prev` `done` `skip`）も変えられます。

## 注意点

- 見終わったかどうかは、その端末のブラウザに保存します。別の端末やブラウザでは、もう一度出ます。共有端末で人ごとに分けたいときは、`data-tourdock-key` に利用者IDを含めてください。
- 1回の案内は5つ前後までがおすすめです。多いと途中で閉じられます。
- 複数のページにまたがる案内には対応していません。ページごとに分けてください。
- 案内の間は、後ろの画面を操作できません。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## テスト

```
npm test
```

Node.js 18 以降で動きます。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
