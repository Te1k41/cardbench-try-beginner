// As a web page: served from a folder address like the real one, opened at the front door.
// Run: node tests/try-web.js
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { open, stopAll } = require('./browser.js');

const root = path.join(__dirname, '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-web-'));
const BASE = '/cardbench-try-beginner/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((request, answer) => {
  const asked = request.url.split('?')[0];
  const file = path.join(root, asked === BASE ? 'index.html' : asked.slice(BASE.length));
  if (!asked.startsWith(BASE) || !/^(index\.html|app[\\/][a-z]+\.(html|js|css))$/.test(path.relative(root, file)) || !fs.existsSync(file)) return answer.writeHead(404).end();
  answer.writeHead(200, { 'content-type': TYPES[path.extname(file)] }).end(fs.readFileSync(file));
});

(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const page = await open(`http://127.0.0.1:${server.address().port}${BASE}`, path.join(work, 'profile'));
  const ready = `location.pathname === '${BASE}app/index.html' && document.getElementById('form')?.disabled === false`;
  await page.until(ready);
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 740, deviceScaleFactor: 1, mobile: true });
  await page.run(`const e = document.getElementById('name'); e.value = 'Web card'; e.dispatchEvent(new Event('input'))`);
  await page.until(`document.getElementById('status').textContent === 'Saved on this computer'`);
  await page.send('Page.reload');
  await page.until(`${ready} && document.getElementById('name').value === 'Web card'`);
  assert.ok((await page.run('document.documentElement.scrollWidth')) <= 390);
  assert.ok((await page.run(`document.getElementById('card').offsetWidth`)) > 200, 'the look did not load');
  assert.deepStrictEqual(page.faults, []);
  console.log('OK   as a web page: the front door leads to the app, it fits a phone screen and keeps the card');
  await page.close();
})()
  .catch((error) => {
    console.log('FAIL ' + error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await stopAll();
    server.close();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });
