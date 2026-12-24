// 画面の上での動き（jsdom で確かめる）。通常版と圧縮版の両方を試す
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const builds = ['tourdock.js', 'tourdock.min.js'];

function setup(code, body, { lang = 'ja', config, before } = {}) {
    const errors = [], warnings = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => errors.push(e));
    vc.on('warn', (m) => warnings.push(m));
    const dom = new JSDOM(`<!DOCTYPE html><html lang="${lang}"><head><title>t</title></head><body>${body}</body></html>`, {
        runScripts: 'outside-only', url: 'https://example.test/app/', pretendToBeVisual: true, virtualConsole: vc
    });
    const w = dom.window;
    // jsdom には配置の計算がないので、見えているかどうかだけを真似る
    w.Element.prototype.getClientRects = function () {
        return this.isConnected && !this.closest('[hidden]') && w.getComputedStyle(this).display !== 'none' ? [{}] : [];
    };
    w.Element.prototype.getBoundingClientRect = function () { return { left: 10, top: 10, width: 100, height: 30, right: 110, bottom: 40, x: 10, y: 10 }; };
    w.Element.prototype.scrollIntoView = function () { };
    if (config) w.TOURDOCK_CONFIG = config;
    if (before) before(w);
    w.eval(code);
    return { w, d: w.document, errors, warnings, td: w.TourDock };
}
const card = (d) => d.querySelector('.tourdock-card');
const title = (d) => d.querySelector('.tourdock-card h2').textContent;
const text = (d) => d.querySelector('.tourdock-card p').textContent;
const press = (w, key, target) => (target || w.document.querySelector('.tourdock h2')).dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const click = (n) => n.click();

const BASIC = `
  <button id="a" data-tourdock="2" data-tourdock-title="二番" data-tourdock-text="説明2">A</button>
  <button id="b" data-tourdock="1" data-tourdock-title="一番" data-tourdock-text="説明1">B</button>
  <button id="h" hidden data-tourdock="1.5" data-tourdock-title="隠れている">H</button>
  <button id="c" data-tourdock="3" data-tourdock-title="三番">C</button>
  <button id="go" data-tourdock-start>使い方を見る</button>`;

for (const file of builds) {
    const code = readFileSync(join(__dirname, '..', 'dist', file), 'utf8');
    const t = (name, fn) => test(`[${file}] ${name}`, fn);

    t('初めての人にだけ自動で始まり、番号順に並び、見えないものは飛ばす', () => {
        const { d, w, td } = setup(code, BASIC);
        assert.ok(td.isActive());
        assert.equal(title(d), '一番');
        assert.equal(d.querySelector('.tourdock-count').textContent, '1 / 3');
        assert.ok(d.querySelector('.tourdock-prev').hidden);
        click(d.querySelector('.tourdock-next'));
        assert.equal(title(d), '二番');
        click(d.querySelector('.tourdock-next'));
        assert.equal(title(d), '三番');
        assert.equal(d.querySelector('.tourdock-next').textContent, '終わる');
        assert.ok(d.querySelector('.tourdock-card p').hidden, '説明がないときは段落を隠す');
        click(d.querySelector('.tourdock-next'));
        assert.equal(td.isActive(), false);
        assert.equal(d.querySelector('.tourdock'), null);
        assert.ok(w.localStorage.getItem('tourdock:/app/'));
        assert.equal(td.seen(), true);
    });

    t('見終わっていれば自動では始まらない。ボタンからは始められる', () => {
        const { d, td } = setup(code, BASIC, { before: (w) => w.localStorage.setItem('tourdock:/app/', '1') });
        assert.equal(td.isActive(), false);
        click(d.getElementById('go'));
        assert.equal(td.isActive(), true);
        assert.equal(title(d), '一番');
    });

    t('body の data-tourdock-key と data-tourdock-auto が効く', () => {
        const a = setup(code, BASIC.replace('<button id="a"', '<button id="a"'), {
            before: (w) => { w.document.body.setAttribute('data-tourdock-key', 'v2'); w.localStorage.setItem('tourdock:/app/', '1'); }
        });
        assert.equal(a.td.isActive(), true, '保存名を変えると、もう一度出る');
        a.td.stop();
        assert.ok(a.w.localStorage.getItem('tourdock:v2'));
        const b = setup(code, BASIC, { before: (w) => w.document.body.setAttribute('data-tourdock-auto', 'manual') });
        assert.equal(b.td.isActive(), false);
    });

    t('auto: always は毎回出る', () => {
        const { td } = setup(code, BASIC, { config: { auto: 'always' }, before: (w) => w.localStorage.setItem('tourdock:/app/', '1') });
        assert.equal(td.isActive(), true);
    });

    t('見出しと説明は文字として出し、HTML として解釈しない', () => {
        const { d, w } = setup(code, `<button data-tourdock="1" data-tourdock-title="&lt;img src=x onerror=alert(1)&gt;" data-tourdock-text="&lt;b&gt;太字&lt;/b&gt;\n2行目">x</button>`);
        assert.equal(title(d), '<img src=x onerror=alert(1)>');
        assert.equal(card(d).querySelector('img'), null);
        assert.equal(card(d).querySelector('b'), null);
        assert.equal(text(d), '<b>太字</b>\n2行目');
        assert.equal(w.document.querySelectorAll('img').length, 0);
    });

    t('Esc・閉じるボタン・矢印キー', () => {
        const ends = [];
        const { d, w, td } = setup(code, BASIC, { config: { onEnd: (why, i) => ends.push([why, i]) } });
        press(w, 'ArrowRight');
        assert.equal(title(d), '二番');
        press(w, 'ArrowLeft');
        assert.equal(title(d), '一番');
        press(w, 'ArrowLeft');
        assert.equal(title(d), '一番', '最初より前には戻らない');
        press(w, 'ArrowRight', d.body);
        assert.equal(td.current(), 1);
        press(w, 'Escape');
        assert.equal(td.isActive(), false);
        assert.deepEqual(ends, [['skip', 1]]);
        click(d.getElementById('go'));
        click(d.querySelector('.tourdock-x'));
        assert.equal(td.isActive(), false);
        assert.equal(ends.length, 2);
    });

    t('ダイアログが外から閉じられても後始末をする', () => {
        const { d, td } = setup(code, BASIC);
        d.querySelector('.tourdock').dispatchEvent(new d.defaultView.Event('close'));
        assert.equal(td.isActive(), false);
        assert.equal(d.querySelector('.tourdock'), null);
    });

    t('戻るときも、途中で消えた項目は飛ばす', () => {
        const { d, td } = setup(code, BASIC);
        td.next(); td.next();
        assert.equal(title(d), '三番');
        d.getElementById('a').hidden = true;
        td.prev();
        assert.equal(title(d), '一番');
        d.getElementById('c').hidden = true;
        assert.equal(td.goTo(2), true);
        assert.equal(td.isActive(), false, '先に案内できるものがなければ終わる');
    });

    t('最後の項目が消えたら、手前で「終わる」になる', () => {
        const { d } = setup(code, BASIC);
        d.getElementById('c').hidden = true;
        click(d.querySelector('.tourdock-next'));
        assert.equal(title(d), '二番');
        assert.equal(d.querySelector('.tourdock-next').textContent, '終わる');
    });

    t('JavaScript から始める。対象なしは画面中央、正しくないセレクタは飛ばす', () => {
        const events = [];
        const { d, w, td, warnings } = setup(code, '<p id="x">x</p>', { config: { auto: 'manual' } });
        ['start', 'step', 'end'].forEach((n) => d.addEventListener('tourdock:' + n, (e) => events.push([n, e.detail.index ?? e.detail.reason ?? e.detail.total])));
        assert.equal(td.start({
            key: 'js', steps: [
                { title: 'ようこそ', text: 'はじめに' },
                { target: '##bad', title: '壊れた' },
                { target: '#none', title: 'ない' },
                { target: '#x', title: 'ある', side: 'top' }
            ]
        }), true);
        assert.equal(title(d), 'ようこそ');
        assert.equal(card(d).getAttribute('data-side'), 'center');
        assert.ok(d.querySelector('.tourdock-hole').hasAttribute('data-empty'));
        assert.ok(warnings.some((m) => String(m).includes('##bad')));
        td.next();
        assert.equal(title(d), 'ある');
        assert.equal(d.querySelector('.tourdock-count').textContent, '2 / 2');
        td.next();
        assert.deepEqual(events, [['start', 2], ['step', 0], ['step', 1], ['end', 'done']]);
        assert.ok(w.localStorage.getItem('tourdock:js'));
    });

    t('案内できる項目がないときは始めない', () => {
        const { td, d, warnings } = setup(code, '<button hidden data-tourdock="1">x</button><button id="go" data-tourdock-start>go</button>');
        assert.equal(td.isActive(), false);
        assert.equal(td.start(), false);
        assert.equal(d.querySelector('.tourdock'), null);
        assert.ok(warnings.length > 0);
    });

    t('1つのページに複数の案内を置ける', () => {
        const { d, w, td } = setup(code, `
          <button data-tourdock="1" data-tourdock-title="基本">a</button>
          <button data-tourdock="1" data-tourdock-tour="report" data-tourdock-title="集計1">b</button>
          <button data-tourdock="2" data-tourdock-tour="report" data-tourdock-title="集計2">c</button>
          <button id="r" data-tourdock-start="report">集計の使い方</button>`);
        assert.equal(title(d), '基本');
        assert.equal(d.querySelector('.tourdock-count').textContent, '1 / 1');
        td.stop();
        click(d.getElementById('r'));
        assert.equal(title(d), '集計1');
        assert.equal(d.querySelector('.tourdock').getAttribute('data-tour'), 'report');
        assert.equal(d.querySelector('.tourdock-count').textContent, '1 / 2');
        td.stop();
        assert.ok(w.localStorage.getItem('tourdock:/app/#report'));
        assert.equal(td.seen({ tour: 'report' }), true);
        td.reset({ tour: 'report' });
        assert.equal(td.seen({ tour: 'report' }), false);
        assert.equal(td.seen(), true);
    });

    t('名前付きの案内だけなら、自動では始まらない', () => {
        const { td } = setup(code, '<button data-tourdock="1" data-tourdock-tour="x">a</button>');
        assert.equal(td.isActive(), false);
    });

    t('<html lang> が日本語以外なら英語のボタンになる。言語を足せる', () => {
        const en = setup(code, BASIC, { lang: 'en-US' });
        assert.equal(en.d.querySelector('.tourdock-next').textContent, 'Next');
        assert.equal(en.d.querySelector('.tourdock-x').getAttribute('aria-label'), 'Close the guide');
        const fr = setup(code, BASIC, { lang: 'fr', config: { auto: 'manual' } });
        fr.td.labels.fr = { next: 'Suivant', prev: 'Retour', done: 'Terminer', skip: 'Fermer', title: 'Guide' };
        fr.td.start();
        assert.equal(fr.d.querySelector('.tourdock-next').textContent, 'Suivant');
        const custom = setup(code, BASIC, { config: { next: 'つぎ' } });
        assert.equal(custom.d.querySelector('.tourdock-next').textContent, 'つぎ');
        assert.equal(custom.d.querySelector('.tourdock-prev').textContent, '戻る');
    });

    t('見た目の埋め込みを止められる。CSP の nonce を付けられる', () => {
        const off = setup(code, BASIC, { config: { css: false } });
        assert.equal(off.d.getElementById('tourdock-css'), null);
        const on = setup(code, BASIC, { config: { nonce: 'abc123' } });
        const st = on.d.getElementById('tourdock-css');
        assert.equal(st.getAttribute('nonce'), 'abc123');
        assert.equal(st.textContent, on.td.css);
        on.td.stop(); on.td.start();
        assert.equal(on.d.querySelectorAll('#tourdock-css').length, 1, '何度始めても1つだけ');
    });

    t('保存先を差し替えられる', () => {
        const mem = new Map();
        const storage = { get: (k) => mem.get(k), set: (k, v) => mem.set(k, v), remove: (k) => mem.delete(k), clear: () => mem.clear() };
        const { td, w } = setup(code, BASIC, { config: { storage, key: 'user-42' } });
        td.stop();
        assert.ok(mem.has('tourdock:user-42'));
        assert.equal(w.localStorage.length, 0);
        assert.equal(td.seen(), true);
        td.resetAll();
        assert.equal(mem.size, 0);
    });

    t('保存先が使えなくても動く', () => {
        const storage = { get() { throw new Error('x'); }, set() { throw new Error('x'); }, remove() { throw new Error('x'); } };
        const { td } = setup(code, BASIC, { config: { storage } });
        assert.equal(td.isActive(), true);
        td.stop();
        assert.equal(td.seen(), false);
        td.reset();
    });

    t('resetAll は TourDock の記録だけを消す', () => {
        const { td, w } = setup(code, BASIC, { config: { auto: 'manual' } });
        w.localStorage.setItem('tourdock:a', '1');
        w.localStorage.setItem('tourdock:b#x', '1');
        w.localStorage.setItem('other', '1');
        td.resetAll();
        assert.equal(w.localStorage.length, 1);
        assert.equal(w.localStorage.getItem('other'), '1');
    });

    t('利用者の関数で例外が起きても、案内は続く', () => {
        const { td, d, errors } = setup(code, BASIC, { config: { onStart() { throw new Error('boom'); }, onStep() { throw new Error('boom'); } } });
        assert.equal(td.isActive(), true);
        assert.equal(title(d), '一番');
        td.next();
        assert.equal(title(d), '二番');
        void errors;
    });

    t('始め直すと、前の案内は restart で終わり、見終わった扱いにしない', () => {
        const ends = [];
        const { td, w } = setup(code, BASIC, { config: { onEnd: (why) => ends.push(why) } });
        td.start();
        assert.deepEqual(ends, ['restart']);
        assert.equal(w.localStorage.getItem('tourdock:/app/'), null);
        assert.equal(w.document.querySelectorAll('.tourdock').length, 1);
    });

    t('終わったら、元の場所にフォーカスを戻す', () => {
        const { td, d } = setup(code, BASIC + '<input id="f">', { config: { auto: 'manual' } });
        d.getElementById('f').focus();
        td.start();
        assert.equal(d.activeElement, d.querySelector('.tourdock h2'));
        td.stop();
        assert.equal(d.activeElement, d.getElementById('f'));
    });

    t('案内の外で入力中の矢印キーは横取りしない', () => {
        const { td, w, d } = setup(code, BASIC + '<input id="f">');
        const ev = new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
        d.getElementById('f').dispatchEvent(ev);
        assert.equal(td.current(), 0);
        assert.equal(ev.defaultPrevented, false);
    });
}
