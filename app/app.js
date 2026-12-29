// The screen: what is typed goes into the deck, the deck is saved and the card is drawn.
(async function () {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  const note = $('picture-note');
  let deck;
  let store;
  let selected; // the id of the card on screen

  const current = () => deck.cards.find((c) => c.id === selected);
  const title = (card, i) => card.name.trim() || 'Card ' + (i + 1) + ' (no name)';

  function say(message, bad) {
    status.textContent = message;
    status.classList.toggle('bad', !!bad);
  }

  function draw() {
    Draw.front($('card'), current(), deck.design);
    drawChoices();
    $('remove-picture').hidden = !current().picture;
    $('fit-note').textContent = Draw.cutOff(current(), deck.design) ? 'The words do not fit on this card: the end is cut off. Make them shorter or try another layout.' : '';
    $('list').replaceChildren(
      ...deck.cards.map((card, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = title(card, i) + (card.copies > 1 ? ' × ' + card.copies : '');
        button.setAttribute('aria-pressed', card.id === selected);
        button.addEventListener('click', () => show(card.id));
        return button;
      }),
    );
  }

  // one picture button for each choice; a colour set shows its three colours
  const choices = [];
  function addChoice(holder, key, option, choose, isChosen, paint) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.key = key;
    button.dataset.value = option.id;
    const picture = document.createElement('span');
    picture.className = key === 'colours' ? 'swatches' : 'thumb';
    button.append(picture, option.name);
    button.addEventListener('click', () => {
      change(choose(option.id));
      showDesign();
    });
    $(holder).append(button);
    choices.push(() => {
      button.setAttribute('aria-pressed', isChosen(option));
      paint(picture, option);
    });
  }
  const small = (picture) => picture.firstElementChild || picture.appendChild(document.createElement('div'));
  const drawChoices = () => choices.forEach((redraw) => redraw());

  function showDesign() {
    for (const key of ['paper', 'edge', 'ink']) $(key).value = deck.design[key];
  }

  function show(id) {
    selected = id;
    for (const field of ['name', 'number', 'text', 'copies']) $(field).value = current()[field];
    $('picture').value = '';
    note.textContent = '';
    $('copies-note').textContent = '';
    draw();
  }

  function showPrinting(on) {
    if (on) {
      Draw.sheets($('sheets'), deck);
      const cards = deck.cards.reduce((sum, c) => sum + c.copies, 0);
      const pages = Cards.sheetsOf(deck.cards).length;
      const cut = deck.cards.flatMap((c, i) => (Draw.cutOff(c, deck.design) ? [title(c, i)] : []));
      $('fit-list').textContent = cut.length ? 'Words are cut off on: ' + cut.join(', ') : '';
      $('count').textContent = `${cards} card${cards > 1 ? 's' : ''} on ${pages} sheet${pages > 1 ? 's' : ''} of paper`;
    }
    $('printing').hidden = !on;
    $('editor').hidden = on;
    window.scrollTo(0, 0);
  }

  async function change(next) {
    deck = next;
    draw();
    try {
      await store.save(deck);
      say('Saved on this computer');
    } catch (error) {
      if (error.message === 'changed-elsewhere') {
        $('form').disabled = true;
        say('Your card was changed in another window. Close this one, or reload it to go on.', true);
      } else say('NOT saved. Keep this window open. The computer may be out of space: try a smaller picture.', true);
    }
  }

  async function smallPicture(file) {
    const bitmap = await createImageBitmap(file);
    const size = Cards.fitSize(bitmap.width, bitmap.height, 1200);
    const canvas = document.createElement('canvas');
    Object.assign(canvas, size);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, size.width, size.height);
    const webp = canvas.toDataURL('image/webp', 0.9);
    if (webp.startsWith('data:image/webp')) return webp;
    // Safari answers with a large PNG: use JPEG, with white behind see-through parts
    const brush = canvas.getContext('2d');
    brush.globalCompositeOperation = 'destination-over';
    brush.fillStyle = '#fff';
    brush.fillRect(0, 0, size.width, size.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  for (const [holder, key, options] of [
    ['layouts', 'layout', Cards.LAYOUTS],
    ['borders', 'border', Cards.BORDERS],
    ['backs', 'back', Cards.BACKS],
  ])
    for (const option of options)
      addChoice(
        holder,
        key,
        option,
        (id) => Cards.setDesign(deck, key, id),
        () => deck.design[key] === option.id,
        (picture) => {
          const design = { ...deck.design, [key]: option.id };
          if (key === 'back') Draw.back(small(picture), design);
          else Draw.front(small(picture), current(), design);
        },
      );
  for (const set of Cards.COLOUR_SETS)
    addChoice(
      'colour-sets',
      'colours',
      set,
      (id) => Cards.setColours(deck, id),
      () => ['paper', 'edge', 'ink'].every((c) => deck.design[c] === set[c]),
      (picture) => {
        if (picture.firstChild) return;
        for (const colour of [set.edge, set.paper, set.ink]) picture.appendChild(document.createElement('i')).style.background = colour;
      },
    );

  try {
    store = await openStore();
    deck = Cards.readDeck(await store.load());
  } catch {
    say('Your saved card could not be opened. Nothing was changed or deleted. Close the app and ask for help.', true);
    return;
  }

  for (const field of ['name', 'number', 'text']) {
    $(field).addEventListener('input', () => change(Cards.setCardField(deck, selected, field, $(field).value)));
  }
  $('copies').addEventListener('input', () => {
    const good = Cards.copiesFrom($('copies').value) !== null;
    $('copies-note').textContent = good ? '' : `A whole number from 1 to 99. Still ${current().copies} for now.`;
    if (good) change(Cards.setCardField(deck, selected, 'copies', $('copies').value));
  });
  $('copies').addEventListener('blur', () => {
    $('copies').value = current().copies;
    $('copies-note').textContent = '';
  });
  $('remove-picture').addEventListener('click', () => {
    if (!confirm(`Remove the picture from "${title(current(), deck.cards.indexOf(current()))}"?`)) return;
    $('picture').value = '';
    change(Cards.setCardField(deck, selected, 'picture', ''));
  });
  $('new-card').addEventListener('click', () => {
    const added = Cards.addCard(deck);
    deck = added.deck;
    show(added.id);
    change(deck);
    $('name').focus();
  });
  $('delete-card').addEventListener('click', () => {
    const name = title(current(), deck.cards.indexOf(current()));
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const left = Cards.removeCard(deck, selected);
    deck = left.deck;
    show(left.id);
    change(deck);
  });
  for (const key of ['paper', 'edge', 'ink']) {
    $(key).addEventListener('input', () => change(Cards.setDesign(deck, key, $(key).value)));
  }
  $('picture').addEventListener('change', async () => {
    const file = $('picture').files[0];
    if (!file) return;
    note.textContent = '';
    const id = selected; // another card may be chosen while the picture is read
    let picture;
    try {
      picture = await smallPicture(file);
    } catch {
      note.textContent = 'That file is not a picture this app can read. Try a photo or a drawing (JPG or PNG).';
      return;
    }
    await change(Cards.setCardField(deck, id, 'picture', picture));
  });

  $('save-backup').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([Cards.toBackup(deck)], { type: 'application/json' }));
    link.download = 'my-cards-' + new Date().toLocaleDateString('sv') + '.cards.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    $('backup-note').textContent = 'Backup made: look for ' + link.download + ' in your Downloads folder.';
  });
  $('load-backup').addEventListener('change', async () => {
    const file = $('load-backup').files[0];
    if (!file) return;
    let loaded;
    try {
      loaded = Cards.readBackup(await file.text());
    } catch {
      $('backup-note').textContent = 'That is not a card backup file. Nothing was changed.';
      $('load-backup').value = '';
      return;
    }
    $('load-backup').value = '';
    const question = `Replace the ${deck.cards.length} card(s) here with the ${loaded.cards.length} card(s) in the file? The cards here will be gone unless you saved a backup of them.`;
    if (!confirm(question)) {
      $('backup-note').textContent = 'Nothing was changed.';
      return;
    }
    deck = loaded;
    showDesign();
    show(deck.cards[0].id);
    $('backup-note').textContent = 'Your backup is loaded.';
    change(deck);
  });

  $('to-print').addEventListener('click', () => showPrinting(true));
  $('to-editor').addEventListener('click', () => showPrinting(false));
  for (const button of document.querySelectorAll('button[data-print]'))
    button.addEventListener('click', () => {
      document.body.dataset.print = button.dataset.print;
      window.print();
    });
  // Ctrl+P or the browser menu: print the cards as they are now, not as they were
  window.addEventListener('beforeprint', () => deck && Draw.sheets($('sheets'), deck));
  window.addEventListener('afterprint', () => delete document.body.dataset.print);

  showDesign();
  show(deck.cards[0].id);
  $('form').disabled = false;
  $('to-print').disabled = false;
  say('Changes are saved on this computer as you make them');
})();
