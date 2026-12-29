const test = require('node:test');
const assert = require('node:assert');
const Rules = require('../app/rules.js');

test('a card needs a name and a whole number from 2 to 12', () => {
  assert.deepStrictEqual(Rules.checkCard(' Dragon ', '9'), { card: { name: 'Dragon', number: 9 } });
  for (const bad of ['', 'abc', '12,50', '9.5', '1', '13', '1e1', '-3']) assert.ok(Rules.checkCard('Dragon', bad).error, bad);
  assert.ok(Rules.checkCard('   ', '9').error);
  assert.ok(Rules.checkCard('x'.repeat(31), '9').error);
});

test('matching or beating the number wins', () => {
  assert.strictEqual(Rules.wins([4, 5], 9), true);
  assert.strictEqual(Rules.wins([6, 5], 9), true);
  assert.strictEqual(Rules.wins([4, 4], 9), false);
});

test('every face of a die is equally likely', () => {
  const seen = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 600; i++) seen[Rules.below(6, () => i)]++;
  assert.deepStrictEqual(seen, [100, 100, 100, 100, 100, 100]);
  // the few numbers at the top that would favour low faces are thrown away
  const given = [0xffffffff, 7];
  assert.strictEqual(Rules.below(6, () => given.shift()), 1);
});

test('a backup brings lost cards back and never removes or overwrites one', () => {
  const old = [{ id: 'a', name: 'Dragon', number: 9 }, { id: 'b', name: 'Cat', number: 4 }];
  const file = Rules.makeBackup(old);
  assert.deepStrictEqual(Rules.readBackup(file, []).cards, old);
  const now = [{ id: 'a', name: 'Dragon', number: 11 }, { id: 'c', name: 'Frog', number: 3 }];
  const { cards, added } = Rules.readBackup(file, now, () => 'new');
  assert.strictEqual(added, 2);
  assert.deepStrictEqual(cards, [...now, { id: 'new', name: 'Dragon', number: 9 }, old[1]]);
  assert.strictEqual(Rules.readBackup(file, cards).added, 0);
});

test('a file that is no backup is refused', () => {
  for (const bad of ['', 'hello', '{}', '[1]', '{"cards":[null]}', '{"cards":[{"name":"X","number":99}]}'])
    assert.ok(Rules.readBackup(bad, []).error, bad);
});

test('nicknames: not empty, not too long, no two alike, six at most', () => {
  assert.deepStrictEqual(Rules.checkPlayer(' Ann ', []), { name: 'Ann' });
  assert.ok(Rules.checkPlayer('  ', []).error);
  assert.ok(Rules.checkPlayer('x'.repeat(21), []).error);
  assert.ok(Rules.checkPlayer('ann', ['Ann']).error);
  assert.ok(Rules.checkPlayer('Gus', ['a', 'b', 'c', 'd', 'e', 'f']).error);
});

test('a won card scores and is set aside, a missed one stays; turns go round', () => {
  const cards = [{ id: 'a', name: 'Dragon', number: 9 }, { id: 'b', name: 'Cat', number: 4 }];
  let game = Rules.newGame(['Ann', 'Ben']);
  game = Rules.turn(game, cards[0], [5, 4]);
  assert.deepStrictEqual([game.players[0].score, game.next, game.aside], [9, 1, ['a']]);
  assert.deepStrictEqual(Rules.pile(game, cards), [cards[1]]);
  game = Rules.turn(game, cards[1], [1, 1]);
  assert.deepStrictEqual([game.players[1].score, game.next, game.aside], [0, 0, ['a']]);
  // every card won: all of them come back
  game = Rules.turn(game, cards[1], [6, 6]);
  assert.deepStrictEqual(Rules.pile(game, cards), cards);
});

test('the first to reach 30 wins at once', () => {
  let game = Rules.newGame(['Ann', 'Ben']);
  game.players[0].score = 24;
  assert.strictEqual(Rules.turn(game, { id: 'a', number: 5 }, [3, 3]).winner, null);
  assert.strictEqual(Rules.turn(game, { id: 'a', number: 6 }, [3, 3]).winner, 'Ann');
});

test('the chance to win: how many of the 36 rolls reach the number', () => {
  assert.deepStrictEqual(['2', ' 7 ', '9', '12'].map((n) => Rules.chance(n)), [100, 58, 28, 3]);
  for (const bad of ['', 'abc', '12,50', '1', '13']) assert.strictEqual(Rules.chance(bad), null, bad);
});
