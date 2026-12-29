// Drives the Edge or Chrome on this computer, with a throw-away profile. Nothing to install.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function findBrowser() {
  const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const places = [process.env.CARD_BROWSER];
  for (const r of roots) places.push(path.join(r, 'Microsoft/Edge/Application/msedge.exe'), path.join(r, 'Google/Chrome/Application/chrome.exe'));
  places.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  const found = places.find((p) => p && fs.existsSync(p));
  if (!found) throw new Error('no Edge or Chrome found; set CARD_BROWSER to its file');
  return found;
}

const running = new Set();
async function stopAll() {
  for (const child of running) child.kill();
  if (running.size) await sleep(1000);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(url, profile) {
  const portFile = path.join(profile, 'DevToolsActivePort');
  fs.rmSync(portFile, { force: true });
  const child = spawn(findBrowser(), ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--window-size=1100,1000', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  const closed = new Promise((r) => child.on('exit', r));
  running.add(child);
  closed.then(() => running.delete(child));
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    if (fs.existsSync(portFile)) port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  }
  if (!port) {
    child.kill();
    throw new Error('the browser did not start');
  }
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let last = 0;
  const waiting = new Map();
  const faults = [];
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') faults.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') faults.push(m.params.entry.text);
    if (!waiting.has(m.id)) return;
    const { resolve, reject } = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject });
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression) => {
    for (let i = 0; i < 100; i++) {
      if (await run(expression)) return;
      await sleep(50);
    }
    throw new Error('never happened: ' + expression + (faults.length ? ' | ' + faults.join(' | ') : ''));
  };
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Page.navigate', { url });
  return {
    send,
    run,
    until,
    downloadsTo: (folder) => send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: folder }),
    faults,
    async attach(selector, file) {
      const { root } = await send('DOM.getDocument');
      const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
      await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    },
    async picture(file) {
      const { data } = await send('Page.captureScreenshot', { captureBeyondViewport: true });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
    },
    async close() {
      send('Browser.close').catch(() => {});
      const gone = await Promise.race([closed.then(() => true), sleep(5000).then(() => false)]);
      if (!gone) child.kill();
      await sleep(300);
    },
  };
}

module.exports = { open, stopAll };
