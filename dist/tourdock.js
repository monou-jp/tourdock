/*!
 * TourDock v1.1.0 - 初めて使う人に、画面の上で操作を順に案内するライブラリ
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 * https://github.com/monou-jp/tourdock
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else if (root) root.TourDock = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.1.0';
    var PREFIX = 'tourdock:';
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) { for (var k in from) if (has(from, k) && from[k] != null) to[k] = from[k]; return to; }
    function warn(m) { if (typeof console !== 'undefined' && console.warn) console.warn('TourDock: ' + m); }

    var DEFAULTS = {
        key: '',                  // 見終わったことを覚える名前。変えると、もう一度表示される
        tour: '',                 // 1つのページに複数の案内を置くときの名前（data-tourdock-tour と対応）
        auto: 'once',             // once: 初めての人にだけ自動で出す / manual: ボタンか API で始める / always: 毎回出す
        steps: null,              // [{ target, title, text, side }]。省略すると data-tourdock 属性から作る
        padding: 6,               // 枠と対象の間のすき間（px）
        side: '',                 // 吹き出しを優先して置く側（top / bottom / left / right）
        css: true,                // false にすると、見た目を埋め込まない（dist/tourdock.css を自分で読み込む）
        nonce: '',                // CSP の nonce。埋め込む <style> に付ける
        storage: null,            // { get(key), set(key, value), remove(key) }。省略すると localStorage
        lang: '',                 // ボタンの言語。省略すると <html lang> から決める
        next: null, prev: null, done: null, skip: null, title: null,  // ボタンなどの文言。省略すると言語に合わせる
        onStart: null, onStep: null, onEnd: null
    };
    // ボタンなどの文言。TourDock.labels.xx = {...} で言語を足せる
    var LABELS = {
        ja: { next: '次へ', prev: '戻る', done: '終わる', skip: '案内を閉じる', title: '使い方' },
        en: { next: 'Next', prev: 'Back', done: 'Done', skip: 'Close the guide', title: 'Guide' }
    };
    var SIDES = ['bottom', 'top', 'right', 'left'];

    // 吹き出しを置く位置。画面からはみ出さない側を選ぶ（prefer → 下 → 上 → 右 → 左 の順）
    function place(t, w, h, vw, vh, gap, prefer) {
        gap = gap == null ? 12 : gap;
        var m = 8,
            left = Math.min(Math.max(m, t.left + t.width / 2 - w / 2), Math.max(m, vw - w - m)),
            top = Math.min(Math.max(m, t.top + t.height / 2 - h / 2), Math.max(m, vh - h - m)),
            fit = {
                // 対象が画面の外にはみ出していても、吹き出しは画面の中に収める
                bottom: t.bottom + gap + h <= vh - m && { side: 'bottom', left: left, top: Math.max(m, t.bottom + gap) },
                top: t.top - gap - h >= m && { side: 'top', left: left, top: Math.min(vh - h - m, t.top - gap - h) },
                right: t.right + gap + w <= vw - m && { side: 'right', left: Math.max(m, t.right + gap), top: top },
                left: t.left - gap - w >= m && { side: 'left', left: Math.min(vw - w - m, t.left - gap - w), top: top }
            },
            order = SIDES.indexOf(prefer) >= 0 ? [prefer].concat(SIDES) : SIDES;
        for (var i = 0; i < order.length; i++) if (fit[order[i]]) return fit[order[i]];
        return { side: 'over', left: left, top: Math.max(m, vh - h - m) };         // 対象が大きいときは、画面の下に重ねる
    }
    var api = { version: VERSION, place: place, labels: LABELS };
    if (!document) return api;

    var CSS = ".tourdock{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;z-index:2147483000;font:inherit;color:inherit}.tourdock::backdrop{background:transparent}.tourdock:not([open]){display:none}.tourdock-hole{position:absolute;border-radius:var(--tourdock-radius,.4rem);box-shadow:0 0 0 200vmax var(--tourdock-shade,rgba(15,25,35,.62));outline:3px solid var(--tourdock-ring,#ffc247);pointer-events:none}.tourdock-hole[data-empty]{outline:none}.tourdock-card{position:absolute;box-sizing:border-box;width:min(22rem,calc(100vw - 16px));max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto;padding:1.1rem 1.2rem;border-radius:.5rem;background:var(--tourdock-bg,#fff);color:var(--tourdock-fg,#1b2a36);box-shadow:0 6px 24px rgba(0,0,0,.28);line-height:1.7;text-align:left}.tourdock-card h2{font-size:1.1rem;font-weight:700;line-height:1.5;letter-spacing:normal;text-transform:none;margin:0 2rem .3rem 0;padding:0;border:0;background:none;box-shadow:none;outline:0;color:inherit}.tourdock-card h2::before,.tourdock-card h2::after{content:none}.tourdock-card p{font-size:1rem;padding:0;border:0;background:none;color:inherit;margin:0 0 1rem;white-space:pre-line;overflow-wrap:anywhere}.tourdock-foot{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}.tourdock-count{margin-right:auto;font-size:.9em}.tourdock-card [hidden]{display:none}.tourdock-card button{font:inherit;width:auto;min-width:0;height:auto;box-shadow:none;text-transform:none;margin:0;padding:.35em 1em;border:1px solid var(--tourdock-key,#0b5c7a);border-radius:.35rem;background:transparent;color:var(--tourdock-key,#0b5c7a);cursor:pointer}.tourdock-card button:focus-visible{outline:3px solid var(--tourdock-ring,#ffc247);outline-offset:2px}.tourdock-card .tourdock-next{background:var(--tourdock-key,#0b5c7a);color:var(--tourdock-key-fg,#fff);font-weight:700}.tourdock-card .tourdock-x{position:absolute;top:.5rem;right:.5rem;width:2.25rem;height:2.25rem;padding:0;border:0;font-size:1.3rem;line-height:1}@media (prefers-reduced-motion: no-preference){.tourdock-hole,.tourdock-card{transition:left .2s,top .2s,width .2s,height .2s}}@media (forced-colors: active){.tourdock-hole{outline-color:Highlight}.tourdock-card{border:2px solid CanvasText}}";

    function langOf(o) {
        var l = String(o.lang || document.documentElement.getAttribute('lang') || 'ja').toLowerCase();
        return has(LABELS, l) ? l : has(LABELS, l.split('-')[0]) ? l.split('-')[0] : 'en';
    }
    function cfg(o) {
        var c = extend(extend(extend({}, DEFAULTS), window.TOURDOCK_CONFIG || {}), o || {});
        var words = LABELS[langOf(c)] || LABELS.en;
        ['next', 'prev', 'done', 'skip', 'title'].forEach(function (k) { if (c[k] == null) c[k] = words[k] || LABELS.en[k]; });
        return c;
    }
    // seen('v2') のような文字列も、{ key, tour } のような指定も受け付ける
    function opt(x) { return cfg(typeof x === 'string' ? { key: x } : x); }

    var localStore = {
        get: function (k) { return window.localStorage.getItem(k); },
        set: function (k, v) { window.localStorage.setItem(k, v); },
        remove: function (k) { window.localStorage.removeItem(k); }
    };
    function storeOf(o) { return o.storage || localStore; }
    function storeKey(o) { return PREFIX + (o.key || window.location.pathname) + (o.tour ? '#' + o.tour : ''); }
    function seen(o) { try { return !!storeOf(o).get(storeKey(o)); } catch (e) { return false; } }
    function remember(o) { try { storeOf(o).set(storeKey(o), String(Date.now())); } catch (e) { /* 覚えられない環境では、次も表示される */ } }
    function forget(o) { try { storeOf(o).remove(storeKey(o)); } catch (e) { /* 何もしない */ } }
    function forgetAll(o) {
        try {
            var s = storeOf(o);
            if (s !== localStore) { if (typeof s.clear === 'function') s.clear(); return; }
            for (var i = window.localStorage.length - 1; i >= 0; i--) {
                var k = window.localStorage.key(i);
                if (k && k.indexOf(PREFIX) === 0) window.localStorage.removeItem(k);
            }
        } catch (e) { /* 何もしない */ }
    }

    function fromAttributes(tour) {
        var list = Array.prototype.filter.call(document.querySelectorAll('[data-tourdock]'), function (n) {
            return (n.getAttribute('data-tourdock-tour') || '') === (tour || '');
        });
        return list.map(function (n, i) {
            return {
                target: n, order: parseFloat(n.getAttribute('data-tourdock')) || 0, i: i,
                title: n.getAttribute('data-tourdock-title') || '', text: n.getAttribute('data-tourdock-text') || '',
                side: n.getAttribute('data-tourdock-side') || ''
            };
        }).sort(function (a, b) { return a.order - b.order || a.i - b.i; });
    }
    function find(s) {
        if (typeof s.target !== 'string') return s.target || null;
        try { return document.querySelector(s.target); } catch (e) { warn('セレクタが正しくありません: ' + s.target); return null; }
    }
    function rectOf(n) { return n && n.isConnected !== false && n.getClientRects().length ? n.getBoundingClientRect() : null; }
    // 今の画面で見えているものだけを案内する（権限で出ていないボタンなどは飛ばす）
    function usable(s) {
        if (!s) return false;
        if (!s.target) return true;                     // 対象なしは、画面中央に出すあいさつ用
        var n = find(s);
        return !!rectOf(n) && window.getComputedStyle(n).visibility !== 'hidden';
    }
    // 利用者の関数で例外が起きても、案内そのものは止めない
    function call(f, args) {
        if (typeof f !== 'function') return;
        try { f.apply(null, args); } catch (e) { setTimeout(function () { throw e; }); }
    }
    function emit(name, detail) {
        try { document.dispatchEvent(new window.CustomEvent('tourdock:' + name, { detail: detail })); } catch (e) { /* 古い環境 */ }
    }

    var cur = null, raf = 0;
    function start(opts) {
        if (!document.body) { warn('ページの読み込みが終わってから呼び出してください'); return false; }
        var o = cfg(opts), steps = (o.steps ? Array.prototype.slice.call(o.steps) : fromAttributes(o.tour)).filter(usable);
        if (!steps.length) { warn('案内できる項目がありません'); return false; }
        if (cur) end('restart');
        if (o.css !== false && !document.getElementById('tourdock-css')) {
            var st = el('style'), head = document.head || document.documentElement;
            st.id = 'tourdock-css'; if (o.nonce) st.setAttribute('nonce', o.nonce); st.textContent = CSS;
            head.insertBefore(st, head.firstChild);
        }
        var d = el('dialog', 'tourdock'), hole = el('div', 'tourdock-hole'), card = el('div', 'tourdock-card'), h = el('h2'), p = el('p'), foot = el('div', 'tourdock-foot');
        var count = el('span', 'tourdock-count'), prev = button(o.prev, 'tourdock-prev'), next = button('', 'tourdock-next'), x = button('×', 'tourdock-x');
        h.id = 'tourdock-title'; p.id = 'tourdock-text'; h.tabIndex = -1;
        d.setAttribute('aria-labelledby', h.id); d.setAttribute('aria-describedby', p.id); x.setAttribute('aria-label', o.skip); x.title = o.skip;
        if (o.tour) d.setAttribute('data-tour', o.tour);
        [count, prev, next].forEach(function (n) { foot.appendChild(n); });
        [h, p, foot, x].forEach(function (n) { card.appendChild(n); });
        d.appendChild(hole); d.appendChild(card); document.body.appendChild(d);
        cur = { o: o, steps: steps, i: -1, d: d, hole: hole, card: card, h: h, p: p, count: count, prev: prev, next: next, focus: document.activeElement };
        next.addEventListener('click', function () { go(cur.i + 1, 1); });
        prev.addEventListener('click', function () { go(cur.i - 1, -1); });
        x.addEventListener('click', function () { end('skip'); });
        d.addEventListener('cancel', function (e) { e.preventDefault(); end('skip'); });
        // Esc を続けて押すと、cancel を止められずに閉じるブラウザがある。そのときも後始末をする
        d.addEventListener('close', function () { if (cur && cur.d === d) end('skip'); });
        if (d.showModal) {
            try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
        } else { d.setAttribute('open', ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); }
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', schedule); window.addEventListener('scroll', schedule, true);
        call(o.onStart, [steps.length]);
        emit('start', { tour: o.tour, total: steps.length });
        go(0, 1);
        return true;
    }
    function el(t, c) { var n = document.createElement(t); if (c) n.className = c; return n; }
    function button(t, c) { var b = el('button', c); b.type = 'button'; b.textContent = t; return b; }
    function onKey(e) {
        if (!cur || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
        if (e.target !== document.body && e.target !== document.documentElement && !cur.d.contains(e.target)) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); go(cur.i + 1, 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur.i - 1, -1); }
        else if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); end('skip'); }
    }
    function nearest(from, dir) {
        for (var j = from; j >= 0 && j < cur.steps.length; j += dir) if (usable(cur.steps[j])) return j;
        return -1;
    }

    function go(i, dir) {
        if (!cur) return;
        dir = dir || (i >= cur.i ? 1 : -1);
        if (i >= cur.steps.length) { end('done'); return; }
        if (i < 0) return;
        i = nearest(i, dir);                            // 途中で消えた項目は飛ばす
        if (i < 0) { if (dir > 0) end('done'); return; }
        cur.i = i;
        var s = cur.steps[i], n = find(s), o = cur.o, last = nearest(i + 1, 1) < 0;
        cur.h.textContent = s.title || o.title; cur.p.textContent = s.text || ''; cur.p.hidden = !s.text;
        cur.count.textContent = (i + 1) + ' / ' + cur.steps.length;
        cur.prev.hidden = nearest(i - 1, -1) < 0; cur.next.textContent = last ? o.done : o.next;
        cur.d.setAttribute('data-step', String(i));
        if (n) {
            var r = n.getBoundingClientRect();
            n.scrollIntoView({ block: r.height > window.innerHeight * 0.7 ? 'start' : 'center', inline: 'nearest' });
        }
        layout(); cur.h.focus({ preventScroll: true });
        call(o.onStep, [i, s]);
        emit('step', { tour: o.tour, index: i, total: cur.steps.length, step: s });
    }
    function schedule() {
        if (raf || !cur) return;
        var f = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
        raf = f(function () { raf = 0; layout(); });
    }
    function layout() {
        if (!cur || cur.i < 0) return;
        var s = cur.steps[cur.i], n = find(s), r = rectOf(n), vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight, c = cur.card, H = cur.hole.style;
        if (!r) {                                       // 対象なし（または消えた）ときは、画面中央に出す
            H.width = H.height = '0px'; H.left = vw / 2 + 'px'; H.top = vh / 2 + 'px'; cur.hole.setAttribute('data-empty', '');
            c.style.left = Math.max(8, (vw - c.offsetWidth) / 2) + 'px'; c.style.top = Math.max(8, (vh - c.offsetHeight) / 2) + 'px';
            c.setAttribute('data-side', 'center'); return;
        }
        var g = cur.o.padding, t = { left: r.left - g, top: r.top - g, width: r.width + g * 2, height: r.height + g * 2 };
        t.right = t.left + t.width; t.bottom = t.top + t.height;
        cur.hole.removeAttribute('data-empty'); H.left = t.left + 'px'; H.top = t.top + 'px'; H.width = t.width + 'px'; H.height = t.height + 'px';
        var q = place(t, c.offsetWidth, c.offsetHeight, vw, vh, 12, s.side || cur.o.side);
        c.style.left = q.left + 'px'; c.style.top = q.top + 'px'; c.setAttribute('data-side', q.side);
    }
    function end(why) {
        if (!cur) return;
        var c = cur; cur = null;
        if (raf) { (window.cancelAnimationFrame || clearTimeout)(raf); raf = 0; }
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule, true);
        c.d.remove();
        if (why !== 'restart') remember(c.o);
        if (c.focus && c.focus.isConnected && c.focus.focus) c.focus.focus({ preventScroll: true });
        call(c.o.onEnd, [why, c.i]);
        emit('end', { tour: c.o.tour, reason: why, step: c.i });
    }

    extend(api, {
        css: CSS,
        start: start,
        stop: function () { end('skip'); },
        next: function () { if (cur) go(cur.i + 1, 1); },
        prev: function () { if (cur) go(cur.i - 1, -1); },
        goTo: function (i) { if (!cur || !(i >= 0 && i < cur.steps.length)) return false; go(i, i >= cur.i ? 1 : -1); return true; },
        isActive: function () { return !!cur; },
        current: function () { return cur ? cur.i : -1; },
        seen: function (x) { return seen(opt(x)); },
        reset: function (x) { forget(opt(x)); },
        resetAll: function (x) { forgetAll(opt(x)); }
    });
    // <button data-tourdock-start>使い方を見る</button>  /  <button data-tourdock-start="report">…</button>
    document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-tourdock-start]') : null;
        if (!b) return;
        e.preventDefault();
        var tour = b.getAttribute('data-tourdock-start');
        start(tour ? { tour: tour } : undefined);
    });
    function auto() {
        var b = document.body, o = {};
        if (!b) return;
        if (b.hasAttribute('data-tourdock-key')) o.key = b.getAttribute('data-tourdock-key');
        if (b.hasAttribute('data-tourdock-auto')) o.auto = b.getAttribute('data-tourdock-auto');
        window.TOURDOCK_CONFIG = extend(window.TOURDOCK_CONFIG || {}, o);
        var c = cfg();
        if (c.auto !== 'always' && (c.auto !== 'once' || seen(c))) return;
        if (c.steps || document.querySelector('[data-tourdock]:not([data-tourdock-tour])')) start();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
    return api;
});
