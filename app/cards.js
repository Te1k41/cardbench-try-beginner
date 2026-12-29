// What a card and a deck are. No screen and no saving here, so the tests can use it.
(function (root) {
  const LAYOUTS = [
    { id: 'classic', name: 'Picture in the middle' },
    { id: 'big', name: 'Big picture' },
    { id: 'words', name: 'Words first' },
    { id: 'full', name: 'Whole picture' },
    { id: 'banner', name: 'Ribbon' },
    { id: 'portrait', name: 'Round picture' },
  ];
  const BACKS = [
    { id: 'star', name: 'Star' },
    { id: 'rings', name: 'Rings' },
    { id: 'diamonds', name: 'Diamonds' },
  ];
  const BORDERS = [
    { id: 'soft', name: 'Soft corners' },
    { id: 'square', name: 'Square' },
    { id: 'round', name: 'Very round' },
    { id: 'double', name: 'Double line' },
    { id: 'stitched', name: 'Stitched' },
    { id: 'corners', name: 'Fancy corners' },
  ];
  const COLOUR_SETS = [
    { id: 'sea', name: 'Sea', paper: '#fff8e7', edge: '#2f6f8f', ink: '#1f2933' },
    { id: 'forest', name: 'Forest', paper: '#f1f7e8', edge: '#2e6b34', ink: '#17301b' },
    { id: 'fire', name: 'Dragon fire', paper: '#fff1de', edge: '#a8321a', ink: '#3b1308' },
    { id: 'night', name: 'Night', paper: '#1f2340', edge: '#d8c25a', ink: '#f4f1ff' },
    { id: 'candy', name: 'Candy', paper: '#fff0f6', edge: '#a8326e', ink: '#3d0f28' },
    { id: 'royal', name: 'Royal', paper: '#f5efff', edge: '#55308f', ink: '#22103f' },
  ];
  const DEFAULT_DESIGN = { border: 'soft', back: 'star', layout: 'classic', paper: '#fff8e7', edge: '#2f6f8f', ink: '#1f2933' };
  const FIELDS = ['name', 'number', 'text', 'picture'];

  const blankCard = (id) => ({ id, name: '', number: '', text: '', picture: '', copies: 1 });
  const freshDeck = () => ({ version: 1, design: { ...DEFAULT_DESIGN }, cards: [blankCard('1')] });

  function allowed(key, value) {
    if (key === 'layout') return LAYOUTS.some((l) => l.id === value);
    if (key === 'back') return BACKS.some((b) => b.id === value);
    if (key === 'border') return BORDERS.some((b) => b.id === value);
    return Object.hasOwn(DEFAULT_DESIGN, key) && /^#[0-9a-f]{6}$/i.test(value);
  }

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  // Nothing saved gives a new deck. Saved data that makes no sense is an error:
  // answering with an empty deck would save over the person's cards.
  function readDeck(saved) {
    if (saved === undefined || saved === null) return freshDeck();
    if (!isObject(saved) || saved.version !== 1 || !Array.isArray(saved.cards) || !saved.cards.every(isObject))
      throw new Error('the saved cards cannot be read');
    const design = { ...DEFAULT_DESIGN, ...saved.design };
    for (const key of Object.keys(DEFAULT_DESIGN)) if (!allowed(key, design[key])) design[key] = DEFAULT_DESIGN[key];
    const cards = saved.cards.map((card, i) => {
      const read = { ...blankCard(String(i + 1)), ...card };
      for (const field of FIELDS) read[field] = String(read[field] ?? '');
      read.id = String(read.id);
      read.copies = copiesFrom(read.copies) ?? 1;
      return read;
    });
    // two cards with one id would be changed and deleted together
    if (new Set(cards.map((c) => c.id)).size < cards.length) cards.forEach((c, i) => (c.id = String(i + 1)));
    return { ...saved, design, cards: cards.length ? cards : [blankCard('1')] };
  }

  function setCardField(deck, id, field, value) {
    const next = field === 'copies' ? copiesFrom(value) : FIELDS.includes(field) ? String(value) : null;
    if (next === null) return deck;
    return { ...deck, cards: deck.cards.map((c) => (c.id === id ? { ...c, [field]: next } : c)) };
  }

  function copiesFrom(value) {
    const text = String(value).trim();
    const n = /^\d+$/.test(text) ? Number(text) : 0;
    return n >= 1 && n <= 99 ? n : null;
  }

  const newId = (cards) => String(Math.max(0, ...cards.map((c) => Number(c.id) || 0)) + 1);

  function addCard(deck) {
    const id = newId(deck.cards);
    return { id, deck: { ...deck, cards: [...deck.cards, blankCard(id)] } };
  }

  // gives the deck and the card to show next
  function removeCard(deck, id) {
    const at = deck.cards.findIndex((c) => c.id === id);
    if (at < 0) return { deck, id: deck.cards[0].id };
    const cards = deck.cards.filter((c) => c.id !== id);
    if (!cards.length) cards.push(blankCard(newId(deck.cards)));
    return { deck: { ...deck, cards }, id: cards[Math.min(at, cards.length - 1)].id };
  }

  function sheetsOf(cards) {
    const all = cards.flatMap((card) => Array(card.copies).fill(card));
    return Array.from({ length: Math.ceil(all.length / 9) }, (_, i) => all.slice(i * 9, i * 9 + 9));
  }

  function setDesign(deck, key, value) {
    return allowed(key, value) ? { ...deck, design: { ...deck.design, [key]: value } } : deck;
  }

  const toBackup = (deck) => JSON.stringify({ app: 'card-maker', deck });

  // Throws for any file that would not give cards, so that loading it cannot empty the deck.
  function readBackup(text) {
    const file = JSON.parse(text);
    if (!isObject(file) || file.app !== 'card-maker' || !isObject(file.deck) || !file.deck.cards?.length) throw new Error('not a card backup');
    const deck = readDeck(file.deck);
    for (const card of deck.cards) if (!card.picture.startsWith('data:image/')) card.picture = '';
    return deck;
  }

  function setColours(deck, id) {
    const set = COLOUR_SETS.find((s) => s.id === id);
    return set ? { ...deck, design: { ...deck.design, paper: set.paper, edge: set.edge, ink: set.ink } } : deck;
  }

  function fitSize(width, height, max) {
    const scale = Math.min(1, max / Math.max(width, height));
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
  }

  const api = { LAYOUTS, BACKS, BORDERS, COLOUR_SETS, setColours, blankCard, freshDeck, readDeck, setCardField, setDesign, fitSize, copiesFrom, addCard, removeCard, sheetsOf, toBackup, readBackup };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Cards = api;
})(this);
