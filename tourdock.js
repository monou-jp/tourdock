/*!
 * TourDock v1.0.0 - 初めて使う人に、画面の上で操作を順に案内するライブラリ
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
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
    else root.TourDock = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.0.0';
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) { for (var k in from) if (has(from, k) && from[k] != null) to[k] = from[k]; return to; }

    var DEFAULTS = {
        key: '',                  // 見終わったことを覚える名前。変えると、もう一度表示される
        auto: 'once',             // once: 初めての人にだけ自動で出す / manual: ボタンか API で始める
        steps: null,              // [{ target, title, text }]。省略すると data-tourdock 属性から作る
        padding: 6,
        next: '次へ', prev: '戻る', done: '終わる', skip: '案内を閉じる',
        onStart: null, onStep: null, onEnd: null
    };
    // 吹き出しを置く位置。画面からはみ出さない側を選ぶ（下 → 上 → 右 → 左 の順）
    function place(t, w, h, vw, vh, gap) {
        gap = gap || 12;
        var m = 8, left = Math.min(Math.max(m, t.left + t.width / 2 - w / 2), Math.max(m, vw - w - m)), top = Math.min(Math.max(m, t.top + t.height / 2 - h / 2), Math.max(m, vh - h - m));
        if (t.bottom + gap + h <= vh - m) return { side: 'bottom', left: left, top: t.bottom + gap };
        if (t.top - gap - h >= m) return { side: 'top', left: left, top: t.top - gap - h };
        if (t.right + gap + w <= vw - m) return { side: 'right', left: t.right + gap, top: top };
        if (t.left - gap - w >= m) return { side: 'left', left: t.left - gap - w, top: top };
        return { side: 'over', left: left, top: Math.max(m, vh - h - m) };         // 対象が大きいときは、画面の下に重ねる
    }
    var api = { version: VERSION, place: place };
    if (!document) return api;

    var CSS = '.tourdock{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;z-index:2147483000;font:inherit}.tourdock::backdrop{background:transparent}.tourdock:not([open]){display:none}' +
        '.tourdock-hole{position:absolute;border-radius:var(--tourdock-radius,.4rem);box-shadow:0 0 0 200vmax var(--tourdock-shade,rgba(15,25,35,.62));outline:3px solid var(--tourdock-ring,#ffc247);pointer-events:none}' +
        '.tourdock-card{position:absolute;box-sizing:border-box;width:min(22rem,calc(100vw - 16px));padding:1.1rem 1.2rem;border-radius:.5rem;background:var(--tourdock-bg,#fff);color:var(--tourdock-fg,#1b2a36);box-shadow:0 6px 24px rgba(0,0,0,.28);line-height:1.7}' +
        '.tourdock-card h2{font-size:1.1rem;line-height:1.5;margin:0 2rem .3rem 0;outline:0}.tourdock-card p{margin:0 0 1rem;white-space:pre-line}.tourdock-foot{display:flex;align-items:center;gap:.5rem}.tourdock-count{margin-right:auto;font-size:.9em}' +
        '.tourdock-card button{font:inherit;padding:.35em 1em;border:1px solid var(--tourdock-key,#0b5c7a);border-radius:.35rem;background:transparent;color:var(--tourdock-key,#0b5c7a);cursor:pointer}.tourdock-card .tourdock-next{background:var(--tourdock-key,#0b5c7a);color:#fff;font-weight:700}' +
        '.tourdock-card .tourdock-x{position:absolute;top:.5rem;right:.5rem;width:2.25rem;height:2.25rem;padding:0;border:0;font-size:1.3rem;line-height:1}@media(prefers-reduced-motion:no-preference){.tourdock-hole,.tourdock-card{transition:left .2s,top .2s,width .2s,height .2s}}';

    function cfg(o) { return extend(extend(extend({}, DEFAULTS), window.TOURDOCK_CONFIG || {}), o || {}); }
    function storeKey(k) { return 'tourdock:' + (k || window.location.pathname); }
    function seen(k) { try { return !!window.localStorage.getItem(storeKey(k)); } catch (e) { return false; } }
    function remember(k) { try { window.localStorage.setItem(storeKey(k), String(Date.now())); } catch (e) { /* 覚えられない環境では、次も表示される */ } }

    function fromAttributes() {
        return Array.prototype.map.call(document.querySelectorAll('[data-tourdock]'), function (n, i) {
            return { target: n, order: parseFloat(n.getAttribute('data-tourdock')) || 0, i: i, title: n.getAttribute('data-tourdock-title') || '', text: n.getAttribute('data-tourdock-text') || '' };
        }).sort(function (a, b) { return a.order - b.order || a.i - b.i; });
    }
    function find(s) { return typeof s.target === 'string' ? document.querySelector(s.target) : s.target || null; }
    // 今の画面で見えているものだけを案内する（権限で出ていないボタンなどは飛ばす）
    function usable(s) {
        if (!s.target) return true;                     // 対象なしは、画面中央に出すあいさつ用
        var n = find(s);
        return !!n && n.getClientRects().length > 0 && window.getComputedStyle(n).visibility !== 'hidden';
    }

    var cur = null;
    function start(opts) {
        if (cur) end('restart');
        var o = cfg(opts), steps = (o.steps || fromAttributes()).filter(usable);
        if (!steps.length) { console.warn('TourDock: 案内できる項目がありません'); return false; }
        if (!document.getElementById('tourdock-css')) {
            var st = document.createElement('style'); st.id = 'tourdock-css'; st.textContent = CSS; document.head.insertBefore(st, document.head.firstChild);
        }
        var d = document.createElement('dialog'), hole = el('div', 'tourdock-hole'), card = el('div', 'tourdock-card'), h = el('h2'), p = el('p'), foot = el('div', 'tourdock-foot');
        var count = el('span', 'tourdock-count'), prev = button(o.prev, 'tourdock-prev'), next = button('', 'tourdock-next'), x = button('×', 'tourdock-x');
        d.className = 'tourdock'; h.id = 'tourdock-title'; p.id = 'tourdock-text'; h.tabIndex = -1;
        d.setAttribute('aria-labelledby', h.id); d.setAttribute('aria-describedby', p.id); x.setAttribute('aria-label', o.skip);
        [count, prev, next].forEach(function (n) { foot.appendChild(n); });
        [h, p, foot, x].forEach(function (n) { card.appendChild(n); });
        d.appendChild(hole); d.appendChild(card); document.body.appendChild(d);
        cur = { o: o, steps: steps, i: -1, d: d, hole: hole, card: card, h: h, p: p, count: count, prev: prev, next: next, focus: document.activeElement };
        next.addEventListener('click', function () { go(cur.i + 1); });
        prev.addEventListener('click', function () { go(cur.i - 1); });
        x.addEventListener('click', function () { end('skip'); });
        d.addEventListener('cancel', function (e) { e.preventDefault(); end('skip'); });
        d.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') go(cur.i + 1); else if (e.key === 'ArrowLeft' && cur.i > 0) go(cur.i - 1);
        });
        if (d.showModal) d.showModal(); else d.setAttribute('open', '');
        window.addEventListener('resize', layout); window.addEventListener('scroll', layout, true);
        if (o.onStart) o.onStart(steps.length);
        go(0);
        return true;
    }
    function el(t, c) { var n = document.createElement(t); if (c) n.className = c; return n; }
    function button(t, c) { var b = el('button', c); b.type = 'button'; b.textContent = t; return b; }

    function go(i) {
        if (!cur) return;
        while (i > cur.i && i < cur.steps.length && !usable(cur.steps[i])) i++;       // 途中で消えた項目も飛ばす
        if (i >= cur.steps.length) { end('done'); return; }
        if (i < 0) return;
        cur.i = i;
        var s = cur.steps[i], n = find(s);
        cur.h.textContent = s.title || '使い方'; cur.p.textContent = s.text || ''; cur.p.hidden = !s.text;
        cur.count.textContent = (i + 1) + ' / ' + cur.steps.length;
        cur.prev.hidden = i === 0; cur.next.textContent = i === cur.steps.length - 1 ? cur.o.done : cur.o.next;
        if (n) n.scrollIntoView({ block: n.getBoundingClientRect().height > window.innerHeight * 0.7 ? 'start' : 'center', inline: 'nearest' });
        layout(); cur.h.focus({ preventScroll: true });
        if (cur.o.onStep) cur.o.onStep(i, s);
    }
    function layout() {
        if (!cur || cur.i < 0) return;
        var n = find(cur.steps[cur.i]), vw = document.documentElement.clientWidth, vh = window.innerHeight, c = cur.card, H = cur.hole.style;
        if (!n) {
            H.width = H.height = '0px'; H.left = vw / 2 + 'px'; H.top = vh / 2 + 'px'; H.outline = 'none';
            c.style.left = (vw - c.offsetWidth) / 2 + 'px'; c.style.top = (vh - c.offsetHeight) / 2 + 'px'; return;
        }
        var r = n.getBoundingClientRect(), g = cur.o.padding, t = { left: r.left - g, top: r.top - g, width: r.width + g * 2, height: r.height + g * 2 };
        t.right = t.left + t.width; t.bottom = t.top + t.height;
        H.outline = ''; H.left = t.left + 'px'; H.top = t.top + 'px'; H.width = t.width + 'px'; H.height = t.height + 'px';
        var q = place(t, c.offsetWidth, c.offsetHeight, vw, vh);
        c.style.left = q.left + 'px'; c.style.top = q.top + 'px'; c.setAttribute('data-side', q.side);
    }
    function end(why) {
        if (!cur) return;
        var c = cur; cur = null;
        window.removeEventListener('resize', layout); window.removeEventListener('scroll', layout, true);
        c.d.remove();
        if (why !== 'restart') remember(c.o.key);
        if (c.focus && c.focus.isConnected && c.focus.focus) c.focus.focus({ preventScroll: true });
        if (c.o.onEnd) c.o.onEnd(why, c.i);
        document.dispatchEvent(new CustomEvent('tourdock:end', { detail: { reason: why, step: c.i } }));
    }

    extend(api, {
        start: start, stop: function () { end('skip'); }, next: function () { if (cur) go(cur.i + 1); }, prev: function () { if (cur) go(cur.i - 1); }, seen: seen,
        reset: function (k) { try { window.localStorage.removeItem(storeKey(k)); } catch (e) { /* 何もしない */ } }
    });
    // <button data-tourdock-start>使い方を見る</button>
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tourdock-start]'); if (b) { e.preventDefault(); start(); } });
    function auto() {
        var b = document.body, o = {};
        if (b.hasAttribute('data-tourdock-key')) o.key = b.getAttribute('data-tourdock-key');
        if (b.hasAttribute('data-tourdock-auto')) o.auto = b.getAttribute('data-tourdock-auto');
        window.TOURDOCK_CONFIG = extend(window.TOURDOCK_CONFIG || {}, o);
        var c = cfg();
        if (c.auto === 'once' && !seen(c.key) && (c.steps || document.querySelector('[data-tourdock]'))) start();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
    return api;
});
