import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { spawn } from 'node:child_process';

function autoPythonBackendPlugin() {
  return {
    name: 'auto-python-backend',
    configureServer(server) {
      let pyProc = null;
      const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];

      const tryStart = (idx) => {
        if (idx >= candidates.length) return;
        const bin = candidates[idx];
        const proc = spawn(bin, ['backend/face_verify.py'], {
          stdio: 'ignore',
          windowsHide: true,
        });
        proc.on('error', () => tryStart(idx + 1));
        proc.on('spawn', () => {
          pyProc = proc;
          console.log(`[unblur] Python backend started automatically (${bin} backend/face_verify.py)`);
        });
      };

      tryStart(0);

      server.httpServer?.once('close', () => {
        if (pyProc && !pyProc.killed) {
          pyProc.kill();
        }
      });
    },
  };
}

function localApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        const routeMap = {
          '/api/health': { mod: './api/health.js' },
          '/api/verify-face': { mod: './api/verify-face.js' },
          '/api/admin/action': { mod: './api/admin/action.js' },
          '/api/safety/report': { mod: './api/safety/report.js' },
          '/api/notifications/event': { mod: './api/notifications/event.js' },
        };
        let target = routeMap[urlPath];
        if (!target && urlPath.startsWith('/api/')) {
          const parts = urlPath.slice(5).split('/').filter(Boolean);
          if (parts.length === 2 && ['ai', 'auth', 'chat', 'photos'].includes(parts[0])) {
            target = { mod: `./api/${parts[0]}/[action].js`, action: parts[1] };
          }
        }
        if (!target) return next();

        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString('utf8');
          req.body = raw ? JSON.parse(raw) : {};
          req.query = { ...(req.query || {}), ...(target.action ? { action: target.action } : {}) };

          const wrappedRes = {
            statusCode: 200,
            setHeader(k, v) {
              res.setHeader(k, v);
            },
            status(code) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            end(body) {
              res.end(body);
            },
            json(payload) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return this;
            },
          };

          const mod = await server.ssrLoadModule(target.mod);
          await mod.default(req, wrappedRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || 'Local API error' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), autoPythonBackendPlugin(), localApiPlugin()],
});
