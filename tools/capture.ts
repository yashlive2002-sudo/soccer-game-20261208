// Takes the entry's screenshots: serves game/, opens each scene in shots.json in a headless
// Chromium browser (Edge or Chrome) over the DevTools protocol, waits until the page sets
// window.__shotReady, and saves a JPEG of the canvas as rendered, under 256 KiB.
//   node tools/capture.ts [--browser <path>] [--only <name>] [--out <dir>]
// Node 22+ standard library only (it uses the built-in WebSocket and fetch).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const candidates = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browserPath = flag('--browser', candidates.find((p) => existsSync(p)) ?? 'chrome');
const only = flag('--only', '');
const outDir = join(root, flag('--out', 'screenshots'));
const gamePort = 8765;
const debugPort = 9333;

type Shot = { name: string; query: string };
const shots: Shot[] = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')).filter((s: Shot) => !only || s.name.startsWith(only));

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(gamePort)], { stdio: 'ignore' });
const profile = join(root, '.shots-tmp', 'profile');
mkdirSync(profile, { recursive: true });
const browser = spawn(browserPath, [
  '--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
  '--window-size=1280,720', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function pageSocket(): Promise<string> {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json() as { type: string; webSocketDebuggerUrl: string }[];
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // the browser is still starting
    }
    await sleep(200);
  }
  throw new Error('the browser never opened a page');
}

function connect(url: string) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map<number, (v: any) => void>();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)!(msg.error ? { error: msg.error } : msg.result);
      waiting.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      console.error('page error:', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      console.error('console error:', msg.params.args.map((a: any) => a.value ?? a.description).join(' '));
    }
  });
  const ready = new Promise<void>((r) => ws.addEventListener('open', () => r()));
  const send = (method: string, params: object = {}) => new Promise<any>((resolve) => {
    id += 1;
    waiting.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  return { ready, send, close: () => ws.close() };
}

/**
 * --play: a smoke test of the real game in the browser. Opens the title, presses Enter to kick
 * off, then runs, sprints, passes, charges and releases a shot and tackles with real key and
 * mouse events, saving a frame after each step to .shots-tmp/ and printing any page error.
 */
async function playthrough(cdp: ReturnType<typeof connect>) {
  const key = async (type: string, code: string, k: string) => cdp.send('Input.dispatchKeyEvent', { type, code, key: k, windowsVirtualKeyCode: k === 'Enter' ? 13 : k === ' ' ? 32 : k.toUpperCase().charCodeAt(0) });
  const tap = async (code: string, k: string) => { await key('keyDown', code, k); await sleep(60); await key('keyUp', code, k); };
  const click = async (x: number, y: number, button = 'left') => {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1 });
  };
  const snap = async (name: string) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
    writeFileSync(join(root, '.shots-tmp', name), Buffer.from(r.data, 'base64'));
    const s = await cdp.send('Runtime.evaluate', { expression: 'document.getElementById("status").textContent' });
    console.log(`${name}: status "${s.result.value}"`);
  };
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${gamePort}/index.html` });
  await sleep(2500);
  await snap('play-0-title.jpg');
  await tap('Enter', 'Enter');
  await sleep(2500);
  await snap('play-1-kickoff.jpg');
  await click(760, 380);
  await key('keyDown', 'KeyD', 'd');
  await key('keyDown', 'ShiftLeft', 'Shift');
  await sleep(1500);
  await key('keyUp', 'ShiftLeft', 'Shift');
  await click(900, 300);
  await sleep(800);
  await key('keyDown', 'Space', ' ');
  await sleep(500);
  await key('keyUp', 'Space', ' ');
  await sleep(1200);
  await key('keyUp', 'KeyD', 'd');
  await snap('play-2-running.jpg');
  await tap('KeyQ', 'q');
  await tap('Tab', 'Tab');
  await sleep(4000);
  await snap('play-3-later.jpg');
  await tap('KeyP', 'p');
  await sleep(300);
  await snap('play-4-paused.jpg');
}

try {
  const cdp = connect(await pageSocket());
  await cdp.ready;
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  if (args.includes('--play')) {
    await playthrough(cdp);
    shots.length = 0;
  }
  for (const shot of shots) {
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${gamePort}/index.html${shot.query}` });
    let ok = false;
    for (let i = 0; i < 300 && !ok; i += 1) {
      await sleep(100);
      const r = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true' });
      ok = r && r.result && r.result.value === true;
    }
    if (!ok) { console.error(`${shot.name}: the scene never became ready`); continue; }
    await sleep(300);
    let quality = 90;
    let bytes: Buffer;
    do {
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
      bytes = Buffer.from(r.data, 'base64');
      quality -= 6;
    } while (bytes.length > 250 * 1024 && quality > 30);
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes (quality ${quality + 6})`);
  }
  cdp.close();
} finally {
  browser.kill();
  server.kill();
}
