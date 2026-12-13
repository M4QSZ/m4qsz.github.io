import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const WIDTH = 1200;
const HEIGHT = 630;
const RENDER_WIDTH = 1440;
const RENDER_HEIGHT = 756; // Exact 1200:630 (40:21) aspect ratio
const MAX_WHATSAPP_BYTES = 300 * 1024; // WhatsApp drops OG images > 300 KB

const distDir = resolve('dist');
const assetsDir = resolve('src/assets');
if (!existsSync(distDir)) {
  console.error('Missing dist/. Run `npm run build` first.');
  process.exit(1);
}
mkdirSync(assetsDir, { recursive: true });

const browserCandidates = [
  process.env.OG_BROWSER,
  process.env.PDF_BROWSER,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const browser = browserCandidates.find((p) => existsSync(p));
if (!browser) {
  console.error('No headless Chromium/Chrome/Edge found for OG cover generation.');
  process.exit(1);
}

const OG_CAPTURE_STYLE = `
<style id="og-capture-override">
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    width: ${RENDER_WIDTH}px !important;
    height: ${RENDER_HEIGHT}px !important;
    overflow: hidden !important;
    background: #080912 !important;
  }
  .site-header {
    position: fixed !important;
    inset: 0 0 auto 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    margin-bottom: 0 !important;
  }
  .site-header .bar {
    height: 76px !important;
    width: 92% !important;
  }
  #main-nav, .nav-controls, #menu,
  .intro-actions, .social,
  .workspace .motion,
  #mm-peek, #mini-miguel-panel {
    display: none !important;
  }
  .site-header .bar::after {
    content: "m4qsz.github.io";
    font: 600 0.95rem "DM Sans", sans-serif;
    letter-spacing: 0.02em;
    color: rgba(226, 225, 240, 0.82);
    padding: 7px 15px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(16, 16, 36, 0.52);
  }
  .studio {
    min-height: ${RENDER_HEIGHT}px !important;
    height: ${RENDER_HEIGHT}px !important;
    padding: 24px 0 236px !important;
    align-items: center !important;
  }
  .intro {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
  .intro .available {
    font-size: 1rem !important;
    gap: 10px !important;
  }
  .intro h1 {
    font-size: 5.3rem !important;
    margin: 12px 0 6px !important;
    line-height: 1.08 !important;
  }
  .intro .profession {
    font-size: 2.5rem !important;
    line-height: 1.2 !important;
  }
  .intro p {
    font-size: 1.18rem !important;
    line-height: 1.48 !important;
    max-width: 34ch !important;
    margin: 16px auto 0 !important;
    color: #e4e3f2 !important;
  }
  .dock {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
    bottom: 26px !important;
    padding: 13px 12px 10px !important;
  }
  .dock a {
    width: 92px !important;
    gap: 6px !important;
    font-size: 0.88rem !important;
  }
  .dock .app-icon {
    width: 44px !important;
    height: 44px !important;
  }
  /* Deterministic golden twilight frame */
  .workspace * {
    animation-play-state: paused !important;
  }
  .workspace .night {
    animation: none !important;
    opacity: 0.24 !important;
  }
  .workspace .cloud {
    animation: none !important;
    transform: translateX(-28px) !important;
  }
  .workspace .train {
    animation: none !important;
    transform: translateX(175px) !important;
  }
  .workspace .twinkle {
    animation: none !important;
    opacity: 0.82 !important;
  }
  .workspace .far .twinkle {
    opacity: 0.5 !important;
  }
  /* Keep MQ avatar cleanly tucked at bottom-right without overlapping the plush fox */
  .mm-dock {
    right: 4px !important;
    bottom: -2px !important;
  }
  .mm-launcher {
    transform: scale(0.88) !important;
    transform-origin: bottom right !important;
  }
  .mm-status-dot {
    display: none !important;
  }
</style>`;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Not a valid JPEG buffer');
  }
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    const length = buf.readUInt16BE(offset);
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    offset += length;
  }
  throw new Error('JPEG SOF header not found');
}

function createCdpClient(wsUrl) {
  return new Promise((resolveClient, rejectClient) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolveClient({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { res, rej, method });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        once(eventName) {
          return new Promise((res) => {
            const list = listeners.get(eventName) || [];
            list.push(res);
            listeners.set(eventName, list);
          });
        },
        close() {
          try {
            ws.close();
          } catch {}
        },
      });
    });

    ws.addEventListener('error', (err) => rejectClient(err));
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej, method } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(`CDP ${method}: ${msg.error.message}`));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        const list = listeners.get(msg.method);
        listeners.delete(msg.method);
        for (const fn of list) fn(msg.params);
      }
    });
  });
}

async function waitForDevTools(port, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Timed out waiting for Chrome DevTools endpoint');
}

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = join(distDir, urlPath);
  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = join(filePath, 'index.html');
  }
  if (!existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = extname(filePath);
  const type = mimeTypes[ext] || 'application/octet-stream';
  if (ext === '.html') {
    const html = readFileSync(filePath, 'utf8').replace('</head>', `${OG_CAPTURE_STYLE}</head>`);
    res.writeHead(200, { 'Content-Type': type });
    res.end(html);
    return;
  }
  res.writeHead(200, { 'Content-Type': type });
  res.end(readFileSync(filePath));
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port: httpPort } = server.address();
const baseUrl = `http://127.0.0.1:${httpPort}`;

// Pick an ephemeral port for Chrome remote debugging and wait for release
const probe = createServer();
await new Promise((r) => probe.listen(0, '127.0.0.1', r));
const { port: cdpPort } = probe.address();
await new Promise((r) => probe.close(r));

const profileDir = mkdtempSync(join(tmpdir(), 'og-cover-'));
const chrome = spawn(
  browser,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--hide-scrollbars',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profileDir}`,
    `--window-size=${RENDER_WIDTH},${RENDER_HEIGHT}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
let chromeStderr = '';
chrome.stderr?.on('data', (chunk) => {
  chromeStderr += String(chunk);
});

const targets = [
  { route: '/', out: join(assetsDir, 'og-cover-es.jpg'), label: 'ES' },
  { route: '/en/', out: join(assetsDir, 'og-cover-en.jpg'), label: 'EN' },
];

try {
  const wsUrl = await waitForDevTools(cdpPort);
  const cdp = await createCdpClient(wsUrl);
  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: RENDER_WIDTH,
      height: RENDER_HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const { route, out, label } of targets) {
      const loadDone = cdp.once('Page.loadEventFired');
      await cdp.send('Page.navigate', { url: `${baseUrl}${route}` });
      await loadDone;

      // Wait for fonts, images, and paint a deterministic seeded rain + settled frame
      await cdp.send('Runtime.evaluate', {
        awaitPromise: true,
        expression: `(async () => {
          await document.fonts.ready;
          const imgs = Array.from(document.images).filter((img) => img.loading !== 'lazy');
          await Promise.race([
            Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; }))),
            new Promise((r) => setTimeout(r, 3000)),
          ]);

          // Pause workspace animation loop and paint a crisp deterministic rain frame
          const scene = document.querySelector('.workspace');
          if (scene) {
            scene.classList.add('paused');
            const canvas = scene.querySelector('canvas');
            if (canvas) {
              const w = canvas.width = canvas.clientWidth;
              const h = canvas.height = canvas.clientHeight;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, w, h);
                let s = 20261213;
                const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
                const count = Math.round(w * 0.16);
                ctx.strokeStyle = '#e2dbff';
                for (let i = 0; i < count; i++) {
                  const x = rnd() * w;
                  const y = rnd() * h;
                  const len = 6 + rnd() * 16;
                  const bead = i % 3 === 0;
                  ctx.globalAlpha = bead ? 0.3 : 0.15;
                  ctx.lineWidth = bead ? 1.4 : 0.85;
                  ctx.beginPath();
                  if (bead) {
                    ctx.ellipse(x, y, 1, 1.8, 0, 0, Math.PI);
                    ctx.moveTo(x, y - 1);
                    ctx.lineTo(x + 0.15, y - 1 - len * 0.16);
                  } else {
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + len * 0.19, y - len);
                  }
                  ctx.stroke();
                }
              }
            }
          }

          // Force two animation frames so styles & canvas flush completely
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`,
      });

      // Encode high-quality JPEG strictly under WhatsApp's 300 KB limit
      let chosen = null;
      let chosenQuality = 92;
      for (const quality of [92, 90, 88, 85, 82, 78]) {
        const { data } = await cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality,
          fromSurface: true,
          clip: {
            x: 0,
            y: 0,
            width: RENDER_WIDTH,
            height: RENDER_HEIGHT,
            scale: WIDTH / RENDER_WIDTH,
          },
        });
        const buf = Buffer.from(data, 'base64');
        if (buf.length <= MAX_WHATSAPP_BYTES) {
          chosen = buf;
          chosenQuality = quality;
          break;
        }
      }
      if (!chosen) {
        throw new Error(`Failed to compress ${label} OG cover below ${MAX_WHATSAPP_BYTES} bytes`);
      }

      const dims = readJpegDimensions(chosen);
      if (dims.width !== WIDTH || dims.height !== HEIGHT) {
        throw new Error(`Unexpected ${label} OG cover dimensions: ${dims.width}x${dims.height} (expected ${WIDTH}x${HEIGHT})`);
      }

      writeFileSync(out, chosen);
      console.log(
        `Generated ${out} (${dims.width}x${dims.height}, ${(chosen.length / 1024).toFixed(1)} KB, JPEG q=${chosenQuality})`,
      );
    }
  } finally {
    cdp.close();
  }
} catch (err) {
  if (chromeStderr.trim()) {
    console.error('Chrome stderr:\n' + chromeStderr.trim().slice(-1500));
  }
  throw err;
} finally {
  try {
    chrome.kill('SIGKILL');
  } catch {}
  server.closeAllConnections?.();
  server.close();
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
}
