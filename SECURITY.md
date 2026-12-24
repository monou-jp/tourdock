# セキュリティポリシー

## 対応している版

| 版 | 対応 |
|---|---|
| 1.1.x | ✅ |
| 1.0.x | ❌（1.1 に上げてください） |

## 問題の知らせ方

セキュリティ上の問題を見つけた場合は、**公開の Issue には書かず**、次のどちらかで知らせてください。

- GitHub の [Private vulnerability reporting](https://github.com/monou-jp/tourdock/security/advisories/new)
- メール: dev@monou.jp

再現の手順と、影響の範囲を書いてください。受け取ってから 7 日以内に返信します。

## TourDock の安全のための作り

- 見出し・説明は `textContent` で表示し、HTML として解釈しません。利用者が入力した文字を説明に使っても、スクリプトは実行されません。
- `innerHTML`・`eval`・外部への通信は使いません。
- 保存するのは、`tourdock:` から始まるキーと「見終わった時刻」だけです。
- `target` に渡したセレクタは `document.querySelector` で探すだけです。正しくないセレクタでも例外で止まりません。
- 厳しい CSP のサイトでは、`nonce` を指定するか、`css: false` にして `dist/tourdock.css` を読み込んでください。位置合わせは CSSOM（`element.style`）で行うため、`style-src` に `'unsafe-inline'` は不要です。
