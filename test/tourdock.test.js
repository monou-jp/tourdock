const test = require('node:test'), assert = require('node:assert/strict');
const { place } = require('../tourdock.js');
const box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
test('はみ出さない側に置く', () => {
  assert.equal(place(box(400, 100, 100, 40), 300, 150, 1000, 800).side, 'bottom'); assert.equal(place(box(400, 700, 100, 40), 300, 150, 1000, 800).side, 'top');
  assert.equal(place(box(10, 10, 100, 780), 300, 150, 1000, 800).side, 'right'); assert.equal(place(box(890, 10, 100, 780), 300, 150, 1000, 800).side, 'left'); assert.equal(place(box(0, 0, 1000, 800), 300, 150, 1000, 800).side, 'over');
});
test('どこに置いても画面の中に収まる', () => { for (let x = -50; x < 1000; x += 37) for (let y = -50; y < 800; y += 41) for (const [vw, vh] of [[1000, 800], [360, 640]]) { const p = place(box(x, y, 80, 30), 320, 180, vw, vh); assert.ok(p.left >= 8 && p.left + 320 <= vw - 7, JSON.stringify([x, y, p])); } });
