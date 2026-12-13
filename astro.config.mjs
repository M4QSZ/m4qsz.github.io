import { defineConfig } from 'astro/config';
import {
  callFreeProvider,
  detectConfiguredProvider,
  loadLocalEnv,
} from './scripts/mini-miguel-worker.mjs';

const site = process.env.SITE_URL || 'https://m4qsz.github.io';

/** Dev-only same-origin AI middleware (/ __mq-ai). Never executes during `astro build`. */
function mqDevAiPlugin() {
  return {
    name: 'mq-dev-ai',
    configureServer(server) {
      server.middlewares.use('/__mq-ai', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        const env = await loadLocalEnv(process.cwd());
        const provider = detectConfiguredProvider(env);

        if (req.method === 'GET') {
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, configured: Boolean(provider), provider }));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (!provider) {
            res.statusCode = 200;
            res.end(JSON.stringify({ fallback: true, reason: 'no-key' }));
            return;
          }
          const reply = await callFreeProvider(body, env);
          if (!reply) {
            res.statusCode = 200;
            res.end(JSON.stringify({ fallback: true, reason: 'provider-unavailable' }));
            return;
          }
          res.statusCode = 200;
          res.end(JSON.stringify(reply));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
    },
  };
}

export default defineConfig({
  output: 'static',
  site,
  devToolbar: { enabled: false },
  vite: {
    plugins: [mqDevAiPlugin()],
  },
});
