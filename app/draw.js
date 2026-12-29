// Draws cards, backs and the sheets to print. The preview and the print use the same drawing.
(function (root) {
  const el = (tag, className, text) => {
    const made = document.createElement(tag);
    if (className) made.className = className;
    if (text) made.textContent = text;
    return made;
  };
  const shape = (svg, tag, attributes) => {
    const made = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
    svg.append(made);
    return made;
  };

  function front(view, card, design) {
    if (!view.firstElementChild) view.append(document.getElementById('front-template').content.cloneNode(true));
    view.className = 'card layout-' + design.layout + ' border-' + design.border;
    for (const colour of ['paper', 'edge', 'ink']) view.style.setProperty('--' + colour, design[colour]);
    view.querySelector('.card-name').textContent = card.name;
    view.querySelector('.card-number').textContent = card.number;
    view.querySelector('.card-text').textContent = card.text;
    const img = view.querySelector('img');
    img.hidden = !card.picture;
    if (card.picture) img.src = card.picture;
    else img.removeAttribute('src');
  }

  // Is something cut off? Measured on an unseen card at its real size.
  function cutOff(card, design) {
    const view = document.getElementById('measure');
    front(view, card, design);
    return [...view.querySelectorAll('.top, .card-name, .card-text')].some((box) => box.scrollHeight > box.clientHeight + 1);
  }

  // Every back looks the same upside down, so it does not matter which end of the paper goes in first.
  const PATTERNS = {
    star(svg, colour) {
      for (const turn of [0, 45]) shape(svg, 'rect', { x: 19.5, y: 32, width: 24, height: 24, fill: colour, transform: `rotate(${turn} 31.5 44)` });
      shape(svg, 'circle', { cx: 31.5, cy: 44, r: 7, fill: 'none', stroke: '#fff', 'stroke-width': 1.5 });
      for (const [x, y] of [[13, 14], [50, 14], [13, 74], [50, 74]]) shape(svg, 'circle', { cx: x, cy: y, r: 3, fill: colour });
    },
    rings(svg, colour) {
      for (const r of [5, 11, 17, 23]) shape(svg, 'circle', { cx: 31.5, cy: 44, r, fill: 'none', stroke: colour, 'stroke-width': 2.5 });
    },
    diamonds(svg, colour) {
      for (let column = -2; column <= 2; column++)
        for (let row = -3; row <= 3; row++) {
          if ((column + row) % 2) continue;
          const x = 31.5 + column * 10;
          const y = 44 + row * 11;
          shape(svg, 'path', { d: `M${x} ${y - 7}L${x + 5} ${y}L${x} ${y + 7}L${x - 5} ${y}Z`, fill: colour });
        }
    },
  };

  function back(view, design) {
    view.className = 'back';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 63 88');
    shape(svg, 'rect', { width: 63, height: 88, fill: design.edge });
    shape(svg, 'rect', { x: 4, y: 4, width: 55, height: 80, rx: 3, fill: design.paper });
    PATTERNS[design.back](svg, design.edge);
    view.replaceChildren(svg);
  }

  function sheet(kind, places, extra) {
    const page = el('div', 'sheet' + (kind.startsWith('test') ? ' test' : ''));
    page.dataset.sheet = kind;
    const grid = el('div', 'grid');
    grid.append(...places);
    page.append(...extra, grid);
    return page;
  }

  function cutLines() {
    return [0, 1, 2, 3].flatMap((i) => {
      const down = el('div', 'cut down');
      down.style.left = 10.5 + i * 63 + 'mm';
      const across = el('div', 'cut across');
      across.style.top = 16.5 + i * 88 + 'mm';
      return [down, across];
    });
  }

  const nine = (make) => Array.from({ length: 9 }, (_, i) => make(i));

  function sheets(holder, deck) {
    const pages = Cards.sheetsOf(deck.cards);
    const frontPages = pages.map((cards) => {
      const page = sheet(
        'fronts',
        cards.map((card) => {
          const view = el('div');
          front(view, card, deck.design);
          return view;
        }),
        [],
      );
      page.append(...cutLines()); // on top of the cards
      return page;
    });
    // one page of backs for every page of fronts; all alike, so their order does not matter
    const backPages = pages.map(() => {
      const bleed = el('div', 'bleed');
      bleed.style.background = deck.design.edge;
      const backs = nine(() => {
        const view = el('div');
        back(view, deck.design);
        return view;
      });
      return sheet('backs', backs, [bleed]);
    });
    holder.replaceChildren(
      ...frontPages,
      ...backPages,
      sheet('test1', nine((i) => el('div', '', i === 4 ? 'Test page\nSIDE 1' : String(i + 1))), [el('div', 'ruler', 'this line is 100 mm long')]),
      sheet('test2', nine(() => el('div', '', 'SIDE 2')), []),
    );
  }

  root.Draw = { front, back, sheets, cutOff };
})(this);
