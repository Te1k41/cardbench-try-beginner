// The rules of the game, with no screen. The page uses them as `Rules`; the tests require() them.
const Rules = {
  // what a person typed -> { card } or { error }
  checkCard(name, numberText) {
    const n = String(name).trim(),
      t = String(numberText).trim();
    if (!n) return { error: 'Give the card a name.' };
    if (n.length > 30) return { error: 'Keep the name to 30 letters or fewer.' };
    if (!/^\d+$/.test(t) || +t < 2 || +t > 12) return { error: 'The number must be a whole number from 2 to 12.' };
    return { card: { name: n, number: +t } };
  },
  makeBackup(cards) {
    return JSON.stringify({ app: 'card-game', cards }, null, 2);
  },
  // adds the file's cards to `now`; a card that is there is never removed or written over
  readBackup(text, now, newId = () => crypto.randomUUID()) {
    const error = 'This is not a card backup file. Your cards are unchanged.';
    let list;
    try {
      list = JSON.parse(text).cards;
    } catch {
      return { error };
    }
    if (!Array.isArray(list)) return { error };
    const cards = [...now];
    for (const c of list) {
      const { card } = Rules.checkCard(c?.name ?? '', c?.number ?? '');
      if (!card) return { error };
      if (cards.some((x) => x.name === card.name && x.number === card.number)) continue;
      const taken = typeof c.id !== 'string' || cards.some((x) => x.id === c.id);
      cards.push({ id: taken ? newId() : c.id, ...card });
    }
    return { cards, added: cards.length - now.length };
  },
  checkPlayer(text, names) {
    const name = String(text).trim();
    if (!name) return { error: 'Type a nickname.' };
    if (name.length > 20) return { error: 'Keep the nickname to 20 letters or fewer.' };
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return { error: 'That nickname is taken.' };
    if (names.length >= 6) return { error: 'Six players at most.' };
    return { name };
  },
  newGame(names) {
    return { players: names.map((name) => ({ name, score: 0 })), next: 0, aside: [], winner: null };
  },
  // the cards that can be drawn; when every card has been won, all of them come back
  pile(game, cards) {
    const left = cards.filter((c) => !game.aside.includes(c.id));
    return left.length ? left : cards;
  },
  // the game after the next player rolled `dice` for `card`
  turn(game, card, dice) {
    const won = Rules.wins(dice, card.number),
      players = game.players.map((p, i) => (won && i === game.next ? { ...p, score: p.score + card.number } : p));
    return {
      players,
      next: (game.next + 1) % players.length,
      aside: won ? [...game.aside, card.id] : game.aside,
      winner: players.find((p) => p.score >= 30)?.name ?? null,
    };
  },
  // percent of the 36 rolls of two dice that win; null when this is no card number
  chance(numberText) {
    const { card } = Rules.checkCard('x', numberText);
    if (!card) return null;
    let good = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (Rules.wins([a, b], card.number)) good++;
    return Math.round((good / 36) * 100);
  },
  wins(dice, number) {
    return dice[0] + dice[1] >= number;
  },
  // a fair pick from 0 to n-1; `random` gives a whole number from 0 to 2^32-1
  below(n, random = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
    const limit = 2 ** 32 - (2 ** 32 % n);
    let x = random();
    while (x >= limit) x = random();
    return x % n;
  },
};
if (typeof module !== 'undefined') module.exports = Rules;
