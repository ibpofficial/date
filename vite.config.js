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
          '/api/photos/upload': './api/photos/upload.js',
          '/api/photos/blurred': './api/photos/blurred.js',
          '/api/photos/delete': './api/photos/delete.js',
          '/api/ai/check-no-human': './api/ai/check-no-human.js',
          '/api/ai/question': './api/ai/question.js',
          '/api/ai/icebreaker': './api/ai/icebreaker.js',
          '/api/auth/send-delete-code': './api/auth/send-delete-code.js',
          '/api/auth/verify-delete-code': './api/auth/verify-delete-code.js',
          '/api/auth/validate-age': './api/auth/validate-age.js',
          '/api/verify-face': './api/verify-face.js',
        };
        const modPath = routeMap[urlPath];
        if (!modPath) return next();

        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString('utf8');
          req.body = raw ? JSON.parse(raw) : {};

          const wrappedRes = {
            statusCode: 200,
            status(code) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            json(payload) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return this;
            },
          };

          const mod = await server.ssrLoadModule(modPath);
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
