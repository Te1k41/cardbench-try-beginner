const test = require('node:test');
const assert = require('node:assert');
const C = require('../app/cards.js');

test('a first start gives one empty card', () => {
  const deck = C.readDeck(undefined);
  assert.strictEqual(deck.cards.length, 1);
  assert.strictEqual(deck.cards[0].name, '');
});

test('saved cards come back as they were, and nothing is dropped', () => {
  let deck = C.freshDeck();
  deck = C.setCardField(deck, '1', 'name', 'Dragon');
  deck = C.setCardField(deck, '1', 'number', '12,50');
  deck = C.setDesign(deck, 'layout', 'big');
  deck.cards.push({ ...C.blankCard('2'), name: 'Knight', extra: 'kept' });
  assert.deepStrictEqual(C.readDeck(JSON.parse(JSON.stringify(deck))), deck);
});

test('saved data that cannot be read is refused, never replaced by an empty deck', () => {
  for (const bad of ['text', 5, {}, { version: 2, cards: [] }, { version: 1, cards: 'x' }, { version: 1, cards: [null] }])
    assert.throws(() => C.readDeck(bad), JSON.stringify(bad));
});

test('a layout or colour that does not exist changes nothing', () => {
  const deck = C.freshDeck();
  assert.strictEqual(C.setDesign(deck, 'layout', 'nope'), deck);
  assert.strictEqual(C.setDesign(deck, 'paper', 'red; x'), deck);
  assert.strictEqual(C.setDesign(deck, 'paper', '#000000').design.paper, '#000000');
});

test('a big picture is made smaller and keeps its shape; a small one stays', () => {
  assert.deepStrictEqual(C.fitSize(4000, 3000, 1200), { width: 1200, height: 900 });
  assert.deepStrictEqual(C.fitSize(300, 200, 1200), { width: 300, height: 200 });
});

test('a deck saved before there were backs gets one, and an unknown back is not taken', () => {
  const old = C.freshDeck();
  delete old.design.back;
  assert.strictEqual(C.readDeck(old).design.back, 'star');
  const deck = C.freshDeck();
  assert.strictEqual(C.setDesign(deck, 'back', 'nope'), deck);
  assert.strictEqual(C.setDesign(deck, 'back', 'rings').design.back, 'rings');
});

test('cards can be added and removed, and the last one leaves an empty card', () => {
  const one = C.setCardField(C.freshDeck(), '1', 'name', 'A');
  const two = C.addCard(one);
  assert.strictEqual(two.id, '2');
  assert.strictEqual(two.deck.cards.length, 2);
  const left = C.removeCard(two.deck, '1');
  assert.deepStrictEqual([left.id, left.deck.cards.map((c) => c.id)], ['2', ['2']]);
  const none = C.removeCard(left.deck, '2');
  assert.deepStrictEqual(none.deck.cards, [C.blankCard(none.id)]);
  assert.strictEqual(C.removeCard(two.deck, 'nope').deck, two.deck);
});

test('how many copies is a whole number from 1 to 99', () => {
  assert.strictEqual(C.copiesFrom('3'), 3);
  for (const bad of ['', 'abc', '12,50', '1.5', '0', '-2', '100']) assert.strictEqual(C.copiesFrom(bad), null, bad);
  assert.strictEqual(C.setCardField(C.freshDeck(), '1', 'copies', 'abc').cards[0].copies, 1);
  assert.strictEqual(C.readDeck({ version: 1, cards: [{ id: '1' }] }).cards[0].copies, 1);
});

test('copies go on sheets of nine', () => {
  const cards = [{ id: 'a', copies: 3 }, { id: 'b', copies: 8 }];
  assert.deepStrictEqual(C.sheetsOf(cards).map((s) => s.map((c) => c.id).join('')), ['aaabbbbbb', 'bb']);
});

test('a backup file gives the same deck back', () => {
  let deck = C.setCardField(C.freshDeck(), '1', 'picture', 'data:image/png;base64,AAAA');
  deck = C.setCardField(deck, '1', 'copies', '4');
  assert.deepStrictEqual(C.readBackup(C.toBackup(deck)), deck);
});

test('a file that is not a backup is refused, and a picture from the internet is left out', () => {
  for (const bad of ['', 'hello', '{}', '{"app":"other","deck":{"version":1,"cards":[{}]}}', '{"app":"card-maker"}', '{"app":"card-maker","deck":{"version":1,"cards":[]}}'])
    assert.throws(() => C.readBackup(bad), bad);
  const file = C.toBackup(C.setCardField(C.freshDeck(), '1', 'picture', 'https://example.com/a.png'));
  assert.strictEqual(C.readBackup(file).cards[0].picture, '');
});

const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test('every ready colour set can be read, and choosing one sets its three colours', () => {
  assert.ok(C.COLOUR_SETS.length >= 6);
  for (const set of C.COLOUR_SETS) {
    assert.ok(contrast(set.ink, set.paper) >= 4.5, set.id + ' writing');
    assert.ok(contrast(set.edge, set.paper) >= 4.5, set.id + ' ribbon');
    const { paper, edge, ink } = C.setColours(C.freshDeck(), set.id).design;
    assert.deepStrictEqual([paper, edge, ink], [set.paper, set.edge, set.ink]);
  }
  const deck = C.freshDeck();
  assert.strictEqual(C.setColours(deck, 'nope'), deck);
});

test('cards saved before there were borders keep their look', () => {
  const old = C.freshDeck();
  delete old.design.border;
  assert.strictEqual(C.readDeck(old).design.border, 'soft');
  assert.strictEqual(C.setDesign(old, 'border', 'nope'), old);
});
