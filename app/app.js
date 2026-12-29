const KEY = 'card-game.cards';
const $ = (id) => document.getElementById(id);

// Read from the browser every time, so a second open tab cannot write over cards it never saw.
// Saved data that cannot be read is never written over.
function load() {
  const text = localStorage.getItem(KEY);
  if (text === null) return [];
  const cards = JSON.parse(text);
  if (!Array.isArray(cards)) throw new Error('not a list of cards');
  return cards;
}

// change(cards) returns the new list; false when it could not be saved
function update(change) {
  try {
    localStorage.setItem(KEY, JSON.stringify(change(load())));
    $('trouble').textContent = '';
    return true;
  } catch {
    $('trouble').textContent = 'Your cards could not be saved or read. Nothing was erased.';
    return false;
  }
}

function showCards() {
  let cards = [];
  try {
    cards = load();
  } catch {
    $('trouble').textContent = 'Your saved cards could not be read. Nothing was erased.';
  }
  $('cards').replaceChildren(
    ...cards.map((c) => {
      const li = document.createElement('li'),
        text = document.createElement('span');
      text.textContent = c.name + ', ' + c.number;
      li.append(text, button('Change', c, () => edit(c)), button('Delete', c, () => remove(c)));
      return li;
    }),
  );
  if (!cards.length) $('cards').textContent = 'No cards yet. Make one above.';
}

function button(word, card, act) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'quiet';
  b.textContent = word;
  b.setAttribute('aria-label', word + ' ' + card.name);
  b.addEventListener('click', act);
  return b;
}

function showChance() {
  const percent = Rules.chance($('number').value);
  $('chance').textContent = percent === null ? '' : percent + '% chance to win it';
}
$('number').addEventListener('input', showChance);

// the id of the card being changed; null while a new one is made
let editing = null;

function edit(card) {
  editing = card?.id ?? null;
  $('name').value = card?.name ?? '';
  $('number').value = card?.number ?? '';
  $('save').textContent = card ? 'Save changes' : 'Add card';
  $('cancel').hidden = !card;
  $('problem').textContent = '';
  showChance();
  if (card) $('name').focus();
}
$('cancel').addEventListener('click', () => edit(null));

function remove(card) {
  if (!confirm('Are you sure you want to delete "' + card.name + '"?')) return;
  if (!update((cards) => cards.filter((c) => c.id !== card.id))) return;
  if (editing === card.id) edit(null);
  showCards();
}

$('backup').addEventListener('click', () => {
  let cards;
  try {
    cards = load();
  } catch {
    return showCards();
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([Rules.makeBackup(cards)], { type: 'application/json' }));
  link.download = 'card-game-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  $('backupNote').textContent = 'Backup made. Look for card-game-backup.json in your Downloads folder.';
});

$('restore').addEventListener('change', async () => {
  const file = $('restore').files[0];
  if (!file) return;
  const text = await file.text();
  let result;
  const saved = update((cards) => {
    result = Rules.readBackup(text, cards);
    return result.cards || cards;
  });
  $('restore').value = '';
  if (!saved) return;
  $('backupNote').textContent = result.error || 'Backup loaded. Cards added: ' + result.added + '.';
  showCards();
});

$('make').addEventListener('submit', (e) => {
  e.preventDefault();
  const { card, error } = Rules.checkCard($('name').value, $('number').value);
  $('problem').textContent = error || '';
  if (error) return;
  const change = (cards) =>
    cards.some((c) => c.id === editing)
      ? cards.map((c) => (c.id === editing ? { id: c.id, ...card } : c))
      : [...cards, { id: crypto.randomUUID(), ...card }];
  if (!update(change)) return;
  edit(null);
  $('name').focus();
  showCards();
});

let drawn = null;
// null until a game is started; without one, cards can be tried with no score
let game = null;
const names = [];
// the dice of the drawn card; null until it is rolled
let rolledDice = null;
const GAME_KEY = 'card-game.game';

// kept in the browser after every move, so closing the page loses nothing
function keepGame() {
  try {
    if (game) localStorage.setItem(GAME_KEY, JSON.stringify({ game, drawn, dice: rolledDice, result: $('result').textContent }));
    else localStorage.removeItem(GAME_KEY);
  } catch {
    $('trouble').textContent = 'This game could not be saved. Keep the page open until you finish.';
  }
}

function bringBackGame() {
  try {
    const kept = JSON.parse(localStorage.getItem(GAME_KEY));
    if (!kept?.game?.players?.[kept.game.next] || !Array.isArray(kept.game.aside)) return;
    ({ game, drawn } = kept);
    rolledDice = kept.dice;
    names.push(...game.players.map((p) => p.name));
    showPlayers();
    showGame();
    if (drawn) $('card').textContent = drawn.name + ', ' + drawn.number;
    if (rolledDice) showDice(rolledDice);
    $('result').textContent = kept.result;
    // a card that was drawn still has to be rolled for: closing is no way to swap it
    if (drawn && !rolledDice) {
      $('draw').disabled = true;
      $('roll').disabled = false;
    }
  } catch {
    // a saved game that cannot be read: start without one, the cards are kept apart from it
  }
}

function row(text, ...more) {
  const li = document.createElement('li'),
    span = document.createElement('span');
  span.textContent = text;
  li.append(span, ...more);
  return li;
}

function showPlayers() {
  $('players').replaceChildren(
    ...names.map((n, i) =>
      row(n, button('Remove', { name: n }, () => {
        names.splice(i, 1);
        showPlayers();
      })),
    ),
  );
}

function showGame() {
  $('setup').hidden = !!game;
  $('end').hidden = !game;
  $('end').textContent = game?.winner ? 'New game' : 'End game';
  $('whose').textContent = !game ? 'Try a card' : game.winner ? game.winner + ' wins!' : game.players[game.next].name + "'s turn";
  $('scores').replaceChildren(...(game?.players ?? []).map((p) => row(p.name + ': ' + p.score + ' of 30')));
  $('draw').disabled = !!game?.winner;
  $('roll').disabled = true;
}

// where the dots sit on each face, as cells of a 3 by 3 grid counted from 0
const PIPS = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

function showDice(values) {
  $('dice').replaceChildren(
    ...values.map((value) => {
      const die = document.createElement('div');
      die.className = 'die';
      die.setAttribute('role', 'img');
      die.setAttribute('aria-label', 'Die showing ' + value);
      for (let cell = 0; cell < 9; cell++) {
        const dot = document.createElement('span');
        if (PIPS[value - 1].includes(cell)) dot.className = 'pip';
        die.append(dot);
      }
      return die;
    }),
  );
}

function clearTable() {
  showDice([]);
  drawn = null;
  rolledDice = null;
  $('card').textContent = 'No card drawn yet';
  $('result').textContent = '';
}

$('join').addEventListener('submit', (e) => {
  e.preventDefault();
  const { name, error } = Rules.checkPlayer($('nickname').value, names);
  $('joinProblem').textContent = error || '';
  if (error) return;
  names.push(name);
  $('join').reset();
  $('nickname').focus();
  showPlayers();
});

$('start').addEventListener('click', () => {
  if (names.length < 2) {
    $('joinProblem').textContent = 'Add at least two players.';
    return;
  }
  $('joinProblem').textContent = '';
  game = Rules.newGame(names);
  clearTable();
  showGame();
  keepGame();
});

$('end').addEventListener('click', () => {
  if (!game.winner && !confirm('Are you sure you want to end this game? The scores will be lost.')) return;
  game = null;
  clearTable();
  showGame();
  keepGame();
});

$('draw').addEventListener('click', () => {
  let cards;
  try {
    cards = load();
  } catch {
    return showCards();
  }
  if (!cards.length) {
    $('result').textContent = 'Make a card first.';
    return;
  }
  if (game) {
    // every card was won: shuffle them all back
    if (cards.every((c) => game.aside.includes(c.id))) game.aside = [];
    cards = Rules.pile(game, cards);
  }
  drawn = cards[Rules.below(cards.length)];
  $('card').textContent = drawn.name + ', ' + drawn.number;
  $('result').textContent = '';
  showDice([]);
  // one draw, one roll: nobody may throw a card back by drawing again
  $('draw').disabled = true;
  $('roll').disabled = false;
  rolledDice = null;
  keepGame();
});

$('roll').addEventListener('click', () => {
  const dice = [Rules.below(6) + 1, Rules.below(6) + 1];
  showDice(dice);
  const won = Rules.wins(dice, drawn.number),
    rolled = 'Dice: ' + dice[0] + ' + ' + dice[1] + ' = ' + (dice[0] + dice[1]) + '. ';
  if (!game) {
    $('result').textContent = rolled + (won ? 'You won it!' : 'Missed.');
    $('roll').disabled = true;
    $('draw').disabled = false;
    return;
  }
  const who = game.players[game.next].name;
  game = Rules.turn(game, drawn, dice);
  $('result').textContent = rolled + who + (won ? ' won it: +' + drawn.number + '.' : ' missed.');
  showGame();
  rolledDice = dice;
  keepGame();
});

showCards();
bringBackGame();
