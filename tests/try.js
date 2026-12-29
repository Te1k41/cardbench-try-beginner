// Uses the app like a person: make a card, close the browser, open it again.
// Run: node tests/try.js [folder for the screen pictures]
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { open, stopAll } = require('./browser.js');
const samplePng = require('./sample.js');

const app = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-try-'));
const shots = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'card-try-pictures'));
fs.mkdirSync(shots, { recursive: true });

// a choice button has the value on it; line breaks in typed words must not end up in a selector
const CSS_VALUE = (value) => value.replace(/["\\\n]/g, '');
const put = (id, value) => `(() => { const choice = document.querySelector(${JSON.stringify(`[data-key="${id}"][data-value="${CSS_VALUE(value)}"]`)}); if (choice) return choice.click(); const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const ready = `!document.getElementById('form').disabled`;
const seen = `(() => { const c = document.getElementById('card'); const img = c.querySelector('img'); return {
  name: c.querySelector('.card-name').textContent, number: c.querySelector('.card-number').textContent,
  text: c.querySelector('.card-text').textContent, layout: c.className, paper: c.style.getPropertyValue('--paper'),
  edge: c.style.getPropertyValue('--edge'), picture: img.hidden ? '' : img.src, typed: document.getElementById('name').value,
  size: [c.offsetWidth, c.offsetHeight] }; })()`;
const saved = `document.getElementById('status').textContent === 'Saved on this computer'`;

(async () => {
  const picture = path.join(work, 'sun.png');
  const notPicture = path.join(work, 'notes.txt');
  fs.writeFileSync(picture, samplePng(1600, 1000));
  fs.writeFileSync(notPicture, 'not a picture');
  const profile = path.join(work, 'profile');

  let page = await open(app, profile);
  await page.until(ready);
  await page.picture(path.join(shots, '1-empty.png'));
  await page.run(put('name', 'Sun Dragon'));
  await page.run(put('number', '12,50'));
  await page.run(put('text', 'Flies at noon.\n<b>Not bold</b>'));
  await page.run(put('layout', 'big'));
  await page.run(put('paper', '#e0ffe0'));
  await page.run(put('edge', '#803060'));
  await page.attach('#picture', picture);
  await page.until(`!document.querySelector('#card img').hidden`);
  await page.until(saved);
  await page.attach('#picture', notPicture);
  await page.until(`document.getElementById('picture-note').textContent.includes('not a picture')`);
  const before = await page.run(seen);
  await page.picture(path.join(shots, '2-filled.png'));
  assert.deepStrictEqual(page.faults, []);
  await page.close();

  page = await open(app, profile);
  await page.until(ready);
  const after = await page.run(seen);
  assert.deepStrictEqual(after, before);
  assert.strictEqual(after.name, 'Sun Dragon');
  assert.strictEqual(after.number, '12,50');
  assert.ok(after.picture.startsWith('data:image/'));
  await page.picture(path.join(shots, '3-reopened.png'));
  console.log('OK   closed and reopened: the card is as it was, real size ' + after.size.join(' x ') + ' px (63 x 88 mm is 238 x 333)');

  // the card stays beside the typing, also in a small window and scrolled to the bottom
  for (const [width, height] of [[1100, 900], [800, 600], [600, 600]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const id of ['name', 'text', 'ink']) {
      const [card, box] = await page.run(`(() => { const e = document.getElementById('${id}'); e.scrollIntoView({ block: 'end' }); return ['card', '${id}'].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }); })()`);
      assert.ok(card.left >= box.right && card.right <= width && card.top >= 0 && card.bottom <= height, `card not beside "${id}" in a ${width} x ${height} window`);
    }
    await page.picture(path.join(shots, `beside-${width}.png`));
  }
  await page.send('Emulation.clearDeviceMetricsOverride');
  console.log('OK   the card stays beside what is typed');

  // Safari cannot write WebP and answers with a large PNG instead
  await page.run(`(() => { const real = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = function (type, q) { return real.call(this, type === 'image/webp' ? 'image/png' : type, q); }; })()`);
  await page.attach('#picture', picture);
  await page.until(`document.querySelector('#card img').src.startsWith('data:image/jpeg')`);
  console.log('OK   where the browser cannot write WebP, the picture is kept as a small JPEG');

  // a picture can be taken off again, after asking
  const gone = `document.querySelector('#card img').hidden`;
  await page.run(`window.confirm = () => false; document.getElementById('remove-picture').click()`);
  assert.strictEqual(await page.run(gone), false);
  await page.run(`window.confirm = () => true; document.getElementById('remove-picture').click()`);
  await page.until(saved);
  assert.strictEqual(await page.run(gone), true);
  assert.strictEqual(await page.run(`document.getElementById('remove-picture').hidden`), true);
  assert.strictEqual(await page.run(`document.getElementById('name').value`), 'Sun Dragon');
  console.log('OK   the picture can be removed; "no" keeps it, and the rest of the card stays');

  // empty boxes and letters where a number goes
  await page.run(put('name', ''));
  await page.run(put('number', 'abc'));
  await page.run(put('layout', 'words'));
  await page.until(saved);
  const odd = await page.run(seen);
  assert.deepStrictEqual([odd.name, odd.number], ['', 'abc']);
  await page.picture(path.join(shots, '4-empty-name-words-first.png'));
  console.log('OK   empty name and letters as number are kept as typed');

  // a second window must not save older things over newer ones
  const elsewhere = `new Promise((done) => { const r = indexedDB.open('card-maker'); r.onsuccess = () => { const t = r.result.transaction('deck', 'readwrite'); const s = t.objectStore('deck'); const g = s.get('deck');
    g.onsuccess = () => { g.result.rev += 1; g.result.deck.cards[0].name = 'Newer'; s.put(g.result, 'deck'); }; t.oncomplete = () => done(true); }; })`;
  await page.run(elsewhere);
  await page.run(put('name', 'Older'));
  await page.until(`document.getElementById('status').textContent.includes('another window')`);
  await page.close();
  page = await open(app, profile);
  await page.until(ready);
  assert.strictEqual((await page.run(seen)).name, 'Newer');
  console.log('OK   an old window did not save over newer work');
  assert.deepStrictEqual(page.faults, []);
  await page.close();

  console.log('pictures: ' + shots);
})()
  .catch((error) => {
    console.log('FAIL ' + error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await stopAll();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });
