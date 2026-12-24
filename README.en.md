# TourDock

**A tiny, dependency-free library that walks first-time users through your screen, step by step.**

[Demo & manual (Japanese)](https://monou-jp.github.io/tourdock/) · [Examples](examples/) · [Changelog](CHANGELOG.md) · [日本語](README.md)

Add a few attributes to the buttons and fields you want to explain. The first time someone opens the page, TourDock highlights each one in order and shows your note next to it. After that, it stays out of the way.

![Guiding a user through a table](docs/img/step.png)

## Features

- Write the order and the text as HTML attributes, no JavaScript required
- Shown automatically only once per user; a "How to use" button replays it any time
- Skips elements that aren't visible (e.g. buttons hidden by permissions)
- The callout always stays inside the viewport, including on phones
- Change the key (e.g. `v2`) to show the tour again to everyone
- Multiple named tours on one page
- Keyboard (arrows / Esc) and screen reader support via `<dialog>`; Japanese and English labels, more can be added
- Pluggable storage (e.g. save to your server to remember across devices)
- CSP friendly (nonce or external CSS). Text is never parsed as HTML
- One file, ~11 KB minified / ~4.7 KB gzip, TypeScript types included

## Quick start

```html
<script src="tourdock.min.js" defer></script>

<button data-tourdock="1" data-tourdock-title="New record"
        data-tourdock-text="Start today's record here.">New</button>
<input  data-tourdock="2" data-tourdock-title="Search"
        data-tourdock-text="Part of a name is enough.">
<button data-tourdock-start>How to use</button>
```

Get `tourdock.min.js` from [`dist/`](dist/) or [Releases](https://github.com/monou-jp/tourdock/releases), or load it from jsDelivr:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/tourdock@1.1.0/dist/tourdock.min.js" defer></script>
```

With `<html lang="en">` the buttons are in English automatically.

## Attributes

| Attribute | On | Meaning |
|---|---|---|
| `data-tourdock` | target element | Order (number) |
| `data-tourdock-title` | target element | Heading |
| `data-tourdock-text` | target element | Text (line breaks are kept) |
| `data-tourdock-side` | target element | Preferred side: `top` `bottom` `left` `right` |
| `data-tourdock-tour` | target element | Tour name, for several tours on one page |
| `data-tourdock-start` | button | Starts the tour (value = tour name) |
| `data-tourdock-key` | `<body>` | Storage key (default: page path) |
| `data-tourdock-auto` | `<body>` | `once` (default) / `manual` / `always` |

## JavaScript

```js
TourDock.start({
  key: 'shift-v2',
  steps: [
    { title: 'Welcome', text: 'A one-minute tour.' },              // no target = centered
    { target: '#new', title: 'New record', text: 'Start here.', side: 'right' }
  ],
  onEnd: (reason, index) => console.log(reason, index)            // done / skip
});
TourDock.stop(); TourDock.next(); TourDock.prev(); TourDock.goTo(1);
TourDock.isActive(); TourDock.current();
TourDock.seen('shift-v2'); TourDock.reset('shift-v2'); TourDock.resetAll();
```

Options can also be set globally via `window.TOURDOCK_CONFIG` before the script loads:
`steps`, `key`, `tour`, `auto`, `side`, `padding`, `lang`, `next`/`prev`/`done`/`skip`/`title`, `storage`, `css`, `nonce`, `onStart`/`onStep`/`onEnd`.
Events `tourdock:start`, `tourdock:step` and `tourdock:end` are dispatched on `document`.

Theme with CSS variables: `--tourdock-key`, `--tourdock-key-fg`, `--tourdock-ring`, `--tourdock-shade`, `--tourdock-bg`, `--tourdock-fg`, `--tourdock-radius`.

## Browser support

Recent Chrome, Edge, Firefox and Safari (uses `<dialog>`). Not Internet Explorer. Tested on Chromium.

## Development

```sh
npm install && npm run build && npm test && npm run serve
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

[BSD 3-Clause](LICENSE) © [monou.jp](https://monou.jp)
