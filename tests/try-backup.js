// Too much text, then save a backup and load it, like a person.
// Run: node tests/try-backup.js [folder for pictures]
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { open, stopAll } = require('./browser.js');
const samplePng = require('./sample.js');

const app = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-backup-'));
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'card-try-pictures'));
fs.mkdirSync(out, { recursive: true });

// a choice button has the value on it; line breaks in typed words must not end up in a selector
const CSS_VALUE = (value) => value.replace(/["\\\n]/g, '');
const put = (id, value) => `(() => { const choice = document.querySelector(${JSON.stringify(`[data-key="${id}"][data-value="${CSS_VALUE(value)}"]`)}); if (choice) return choice.click(); const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const click = (selector) => `document.querySelector('${selector}').click()`;
const text = (id) => `document.getElementById('${id}').textContent`;
const list = `[...document.querySelectorAll('#list button')].map((b) => b.textContent)`;
const ready = `!document.getElementById('form').disabled`;
const saved = `document.getElementById('status').textContent === 'Saved on this computer'`;

(async () => {
  const picture = path.join(work, 'sun.png');
  const wrong = path.join(work, 'wrong.json');
  fs.writeFileSync(picture, samplePng(600, 400));
  fs.writeFileSync(wrong, '{"not":"cards"}');
  const downloads = path.join(work, 'downloads');
  let page = await open(app, path.join(work, 'first'));
  await page.until(ready);
  await page.run(put('name', 'Dragon'));
  await page.run(put('text', 'Flies at noon.'));
  assert.strictEqual(await page.run(text('fit-note')), '');
  for (const layout of ['classic', 'big', 'words', 'full', 'banner', 'portrait']) {
    await page.run(put('layout', layout));
    await page.run(put('text', 'far too much text '.repeat(33)));
    assert.ok((await page.run(text('fit-note'))).includes('do not fit'), layout);
    await page.run(put('text', 'Flies at noon.'));
    assert.strictEqual(await page.run(text('fit-note')), '', layout);
  }
  await page.run(put('layout', 'big'));
  await page.run(put('text', 'far too much text '.repeat(33)));
  await page.picture(path.join(out, 'backup-1-too-much-text.png'));
  await page.run(click('#new-card'));
  await page.run(put('name', 'Knight'));
  await page.run(put('copies', '2'));
  await page.run(put('edge', '#803060'));
  await page.attach('#picture', picture);
  await page.until(`!document.querySelector('#card img').hidden`);
  await page.run(click('#to-print'));
  assert.strictEqual(await page.run(text('fit-list')), 'Words are cut off on: Dragon');
  await page.run(click('#to-editor'));
  console.log('OK   too much text is warned about, in all six layouts and before printing');

  await page.downloadsTo(downloads);
  await page.run(click('#save-backup'));
  let files = [];
  for (let i = 0; i < 100 && !files.length; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (fs.existsSync(downloads)) files = fs.readdirSync(downloads).filter((f) => f.endsWith('.cards.json'));
  }
  assert.strictEqual(files.length, 1, 'no backup file arrived');
  const backup = path.join(downloads, files[0]);
  await page.close();

  // a second computer: an empty app
  page = await open(app, path.join(work, 'second'));
  await page.until(ready);
  await page.run(put('name', 'Mine'));
  await page.run(`window.confirm = () => false`);
  await page.attach('#load-backup', wrong);
  await page.until(`${text('backup-note')}.includes('not a card backup')`);
  await page.attach('#load-backup', backup);
  await page.until(`${text('backup-note')} === 'Nothing was changed.'`);
  assert.deepStrictEqual(await page.run(list), ['Mine']);
  await page.run(`window.confirm = () => true`);
  await page.attach('#load-backup', backup);
  await page.until(`${text('backup-note')} === 'Your backup is loaded.'`);
  await page.until(saved);
  await page.close();
  page = await open(app, path.join(work, 'second'));
  await page.until(ready);
  assert.deepStrictEqual(await page.run(list), ['Dragon', 'Knight × 2']);
  assert.strictEqual(await page.run(`document.getElementById('edge').value`), '#803060');
  await page.run(click('#list button:nth-child(2)'));
  assert.ok((await page.run(`document.querySelector('#card img').src`)).startsWith('data:image/'));
  await page.picture(path.join(out, 'backup-2-loaded.png'));
  console.log('OK   a saved backup loads with every card, picture and colour; a wrong file or "no" changes nothing');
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
