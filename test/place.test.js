// 吹き出しの位置決め（DOM を使わない部分）
const test = require('node:test');
const assert = require('node:assert/strict');
const { place, version } = require('../dist/tourdock.js');
const pkg = require('../package.json');

const box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

test('版がpackage.jsonと一致する', () => {
    assert.equal(version, pkg.version);
});

test('はみ出さない側に置く', () => {
    assert.equal(place(box(400, 100, 100, 40), 300, 150, 1000, 800).side, 'bottom');
    assert.equal(place(box(400, 700, 100, 40), 300, 150, 1000, 800).side, 'top');
    assert.equal(place(box(10, 10, 100, 780), 300, 150, 1000, 800).side, 'right');
    assert.equal(place(box(890, 10, 100, 780), 300, 150, 1000, 800).side, 'left');
    assert.equal(place(box(0, 0, 1000, 800), 300, 150, 1000, 800).side, 'over');
});

test('置きたい側を指定できる（入らなければ、ほかの側にする）', () => {
    assert.equal(place(box(400, 300, 100, 40), 300, 150, 1000, 800, 12, 'top').side, 'top');
    assert.equal(place(box(400, 300, 100, 40), 300, 150, 1000, 800, 12, 'right').side, 'right');
    assert.equal(place(box(400, 300, 100, 40), 300, 150, 1000, 800, 12, 'left').side, 'left');
    assert.equal(place(box(400, 10, 100, 40), 300, 150, 1000, 800, 12, 'top').side, 'bottom');
    assert.equal(place(box(400, 300, 100, 40), 300, 150, 1000, 800, 12, 'nonsense').side, 'bottom');
});

test('どこに置いても画面の中に収まる', () => {
    for (let x = -50; x < 1000; x += 37) {
        for (let y = -50; y < 800; y += 41) {
            for (const [vw, vh] of [[1000, 800], [360, 640]]) {
                for (const prefer of ['', 'top', 'bottom', 'left', 'right']) {
                    const p = place(box(x, y, 80, 30), 320, 180, vw, vh, 12, prefer);
                    assert.ok(p.left >= 8 && p.left + 320 <= vw - 7, JSON.stringify([x, y, prefer, p]));
                    assert.ok(p.top >= 8 && p.top + 180 <= vh - 7, JSON.stringify([x, y, prefer, p]));
                }
            }
        }
    }
});
