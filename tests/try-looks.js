// Every layout and border, the ready colours, and the app on a phone-sized screen.
// Run: node tests/try-looks.js [folder for pictures]
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { open, stopAll } = require('./browser.js');
const samplePng = require('./sample.js');

const app = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-looks-'));
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'card-try-pictures'));
fs.mkdirSync(out, { recursive: true });

const put = (id, value) => `(() => { const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const pick = (key, value) => `document.querySelector('[data-key="${key}"][data-value="${value}"]').click()`;
const values = (key) => `[...document.querySelectorAll('[data-key="${key}"]')].map((b) => b.dataset.value)`;
// every card there is, one under each name, for a picture to look at
const gallery = `(() => { const g = document.body.appendChild(document.createElement('div')); g.id = 'gallery'; g.style.cssText = 'position:absolute;left:0;top:0;width:1100px;display:flex;flex-wrap:wrap;gap:8px;background:#ddd;padding:8px;z-index:9';
  const deck = { ...Cards.freshDeck().design }; const card = { name: 'Sun Dragon', number: '7', text: 'Flies at noon. Takes one card from the player on the left.', picture: document.querySelector('#card img').src };
  const designs = [...Cards.LAYOUTS.map((l) => ({ layout: l.id })), ...Cards.BORDERS.map((b) => ({ border: b.id })), ...Cards.COLOUR_SETS.map((c) => ({ paper: c.paper, edge: c.edge, ink: c.ink, layout: 'banner' }))];
  for (const d of designs) { const v = g.appendChild(document.createElement('div')); Draw.front(v, card, { ...deck, ...d }); }
  return designs.filter((d) => Draw.cutOff(card, { ...deck, ...d })).map((d) => JSON.stringify(d)); })()`;

(async () => {
  const picture = path.join(work, 'sun.png');
  fs.writeFileSync(picture, samplePng(600, 500));
  const profile = path.join(work, 'profile');
  let page = await open(app, profile);
  await page.until(`!document.getElementById('form').disabled`);
  await page.run(put('name', 'Sun Dragon'));
  await page.attach('#picture', picture);
  await page.until(`!document.querySelector('#card img').hidden`);
  for (const [key, count] of [['layout', 6], ['border', 6], ['colours', 6], ['back', 3]]) {
    const all = await page.run(values(key));
    assert.strictEqual(all.length, count, key);
    for (const value of all) {
      await page.run(pick(key, value));
      assert.strictEqual(await page.run(`document.querySelector('[data-key="${key}"][data-value="${value}"]').getAttribute('aria-pressed')`), 'true', key + ' ' + value);
    }
  }
  await page.run(pick('layout', 'banner'));
  await page.run(pick('border', 'stitched'));
  await page.run(pick('colours', 'fire'));
  await page.until(`document.getElementById('status').textContent === 'Saved on this computer'`);
  await page.close();
  page = await open(app, profile);
  await page.until(`!document.getElementById('form').disabled`);
  assert.strictEqual(await page.run(`document.getElementById('card').className`), 'card layout-banner border-stitched');
  assert.strictEqual(await page.run(`document.getElementById('edge').value`), '#a8321a');
  console.log('OK   6 layouts, 6 borders, 6 colour sets and 3 backs can be chosen and are kept');
  await page.picture(path.join(out, 'looks-desktop.png'));

  // a phone held upright, then sideways
  for (const [width, height] of [[390, 740], [320, 640], [844, 390], [667, 375], [568, 320], [375, 340]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    const wide = await page.run('document.documentElement.scrollWidth');
    assert.ok(wide <= width, `the page is ${wide} wide on a ${width} screen`);
    for (const id of ['name', 'text', 'ink']) {
      const [card, box] = await page.run(`(() => { document.getElementById('${id}').scrollIntoView({ block: 'end' }); return ['card', '${id}'].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }); })()`);
      const clear = card.bottom <= box.top || card.left >= box.right;
      assert.ok(clear && card.top >= 0 && card.bottom <= height && box.bottom <= height + 1, `card and "${id}" not both in view on ${width} x ${height}: ${JSON.stringify([card, box])}`);
    }
    await page.run('window.scrollTo(0, 0)');
    if (height < 390 && width > 544) await page.run('window.scrollTo(0, 100)');
    if (height < 390 && width > 544) assert.ok((await page.run(`document.getElementById('to-print').getBoundingClientRect().bottom`)) <= height, `Print is out of reach on ${width} x ${height}`);
    const { data } = await page.send('Page.captureScreenshot', {});
    fs.writeFileSync(path.join(out, `looks-phone-${width}.png`), Buffer.from(data, 'base64'));
  }
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 740, deviceScaleFactor: 1, mobile: true });
  await page.picture(path.join(out, 'looks-phone-whole.png'));
  await page.run(`document.getElementById('to-print').click()`);
  assert.ok((await page.run('document.documentElement.scrollWidth')) <= 390, 'the print screen is too wide for a phone');
  console.log('OK   on a phone nothing is wider than the screen, and the card stays in view while typing');

  // the narrowest phone: a warning beside the card, and the print screen
  await page.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
  await page.run(`document.getElementById('to-editor').click()`);
  await page.run(put('text', 'far too much text '.repeat(33)));
  const right = `Math.max(...[...document.querySelectorAll('.preview *, .sheet')].map((e) => e.getBoundingClientRect().right))`;
  assert.ok((await page.run(right)) <= 320, 'the warning pushes the card panel off a 320 screen');
  await page.run(`document.getElementById('to-print').click()`);
  assert.ok((await page.run(right)) <= 320, 'the print sheets stick out of a 320 screen');
  await page.run(`document.getElementById('to-editor').click()`);
  await page.run(put('text', ''));
  console.log('OK   the narrowest phone shows the warning and the print screen whole');

  await page.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false });
  await page.run(`document.getElementById('to-editor').click()`);
  const cut = await page.run(gallery);
  // the ribbon reaches both sides of the frame in every border
  const short = await page.run(`(() => Cards.BORDERS.filter((b) => { const v = document.getElementById('measure'); Draw.front(v, Cards.blankCard('x'), { ...Cards.freshDeck().design, layout: 'banner', border: b.id });
    return Math.abs(v.querySelector('.top').offsetWidth - v.querySelector('.face').clientWidth) > 1; }).map((b) => b.id))()`);
  assert.deepStrictEqual(short, [], 'ribbon stops short');
  assert.deepStrictEqual(cut, []);
  await page.picture(path.join(out, 'looks-gallery.png'));
  console.log('OK   a normal amount of words fits in every layout and border');
  assert.deepStrictEqual(page.faults, []);
  await page.close();
  console.log('pictures: ' + out);
})()
  .catch((error) => {
    console.log('FAIL ' + error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await stopAll();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });
