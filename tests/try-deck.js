// A whole deck, like a person: three cards, one with 3 copies, delete, print.
// Run: node tests/try-deck.js [folder for pictures]
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { open, stopAll } = require('./browser.js');

const app = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-deck-'));
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'card-try-pictures'));
fs.mkdirSync(out, { recursive: true });

// a choice button has the value on it; line breaks in typed words must not end up in a selector
const CSS_VALUE = (value) => value.replace(/["\\\n]/g, '');
const put = (id, value) => `(() => { const choice = document.querySelector(${JSON.stringify(`[data-key="${id}"][data-value="${CSS_VALUE(value)}"]`)}); if (choice) return choice.click(); const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const click = (selector) => `document.querySelector('${selector}').click()`;
const list = `[...document.querySelectorAll('#list button')].map((b) => b.textContent)`;
const ready = `!document.getElementById('form').disabled`;
const saved = `document.getElementById('status').textContent === 'Saved on this computer'`;
const pages = (kind) => `[...document.querySelectorAll('.sheet[data-sheet="${kind}"]')].map((s) => [...s.querySelectorAll('.grid > div')].map((c) => c.querySelector('.card-name')?.textContent ?? 'back'))`;

(async () => {
  const profile = path.join(work, 'profile');
  let page = await open(app, profile);
  await page.until(ready);
  await page.run(put('name', 'Dragon'));
  await page.run(click('#new-card'));
  await page.run(put('name', 'Knight'));
  await page.run(put('copies', '3'));
  await page.run(click('#new-card'));
  await page.run(put('name', 'Castle'));
  for (const odd of ['', 'abc', '12,50']) {
    await page.run(put('copies', odd));
    assert.ok((await page.run(`document.getElementById('copies-note').textContent`)).includes('1 to 99'), odd);
  }
  await page.run(put('copies', '1'));
  assert.deepStrictEqual(await page.run(list), ['Dragon', 'Knight × 3', 'Castle']);
  await page.run(click('#list button'));
  assert.strictEqual(await page.run(`document.querySelector('#card .card-name').textContent`), 'Dragon');
  await page.until(saved);
  await page.picture(path.join(out, 'deck-1-list.png'));

  await page.run(click('#to-print'));
  assert.deepStrictEqual(await page.run(pages('fronts')), [['Dragon', 'Knight', 'Knight', 'Knight', 'Castle']]);
  assert.strictEqual((await page.run(pages('backs'))).length, 1);
  console.log('OK   three cards, one with 3 copies: five fronts and a page of backs');

  // ten copies of one card need a second sheet, on screen and on paper
  await page.run(click('#to-editor'));
  await page.run(put('copies', '10'));
  await page.run(click('#to-print'));
  assert.deepStrictEqual((await page.run(pages('fronts'))).map((p) => p.length), [9, 5]);
  assert.strictEqual(await page.run(`document.getElementById('count').textContent`), '14 cards on 2 sheets of paper');
  await page.send('Emulation.setEmulatedMedia', { media: 'print' });
  for (const kind of ['fronts', 'backs']) {
    await page.run(`document.body.dataset.print = '${kind}'`);
    const { data } = await page.send('Page.printToPDF', { preferCSSPageSize: true });
    const count = (Buffer.from(data, 'base64').toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
    assert.strictEqual(count, 2, kind + ' pages');
  }
  await page.send('Emulation.setEmulatedMedia', { media: '' });
  await page.run(`delete document.body.dataset.print`);
  await page.run(click('#to-editor'));
  await page.run(put('copies', '1'));
  console.log('OK   more than nine cards print on two sheets, fronts and backs');

  // delete asks first: No keeps the card, Yes removes only that one
  await page.run(`window.asked = []; window.confirm = (q) => (asked.push(q), false)`);
  await page.run(click('#delete-card'));
  assert.strictEqual((await page.run(list)).length, 3);
  await page.run(`window.confirm = (q) => (asked.push(q), true)`);
  await page.run(click('#delete-card'));
  assert.deepStrictEqual(await page.run(list), ['Knight × 3', 'Castle']);
  assert.ok((await page.run('asked[0]')).includes('Delete "Dragon"'));
  await page.until(saved);
  await page.close();
  page = await open(app, profile);
  await page.until(ready);
  assert.deepStrictEqual(await page.run(list), ['Knight × 3', 'Castle']);
  console.log('OK   delete asks first, and the deck is the same after reopening');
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
