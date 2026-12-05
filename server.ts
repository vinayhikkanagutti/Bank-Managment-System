import express from 'express';
import { execFileSync, spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const C_BACKEND_PORT = Number(process.env.C_BACKEND_PORT || 8081);
const APP_PORT = 3000;
const ROOT_DIR = process.cwd();
const PROJECT_DIR = path.join(ROOT_DIR, 'Bank_Management_System');
const BACKEND_DIR = path.join(PROJECT_DIR, 'backend');
const DATA_DIR = path.join(PROJECT_DIR, 'data');
const FRONTEND_DIR = path.join(PROJECT_DIR, 'frontend');
const C_BINARY_PATH = path.join(BACKEND_DIR, 'bank_server');

let cServerProcess: ChildProcess | null = null;

function ensureCBackendCompiled(): void {
  const sources = [
    path.join(BACKEND_DIR, 'main.c'),
    path.join(BACKEND_DIR, 'account.c'),
    path.join(BACKEND_DIR, 'banking.c'),
  ];

  let needsCompile = !fs.existsSync(C_BINARY_PATH);
  if (!needsCompile) {
    const binMtime = fs.statSync(C_BINARY_PATH).mtimeMs;
    needsCompile = sources.some((src) => fs.statSync(src).mtimeMs > binMtime);
  }

  if (needsCompile) {
    console.log('[C Backend] Compiling C HTTP server with gcc...');
    execFileSync(
      'gcc',
      ['-Wall', '-Wextra', '-std=c11', ...sources, '-o', C_BINARY_PATH],
      { stdio: 'inherit' }
    );
    console.log('[C Backend] Compilation successful.');
  }
}

function waitForCServer(retries = 25): Promise<void> {
  return new Promise((resolve, reject) => {
    const attempt = (remaining: number) => {
      const req = http.get(
        `http://127.0.0.1:${C_BACKEND_PORT}/api/health`,
        (res) => {
          let raw = '';
          res.on('data', (chunk) => {
            raw += chunk;
          });
          res.on('end', () => {
            try {
              const parsed = JSON.parse(raw);
              if (res.statusCode === 200 && parsed.status === 'ok') {
                resolve();
                return;
              }
            } catch {
              // ignore parse failure while warming up
            }
            if (remaining > 0) {
              setTimeout(() => attempt(remaining - 1), 150);
            } else {
              reject(new Error('C backend health check did not return status=ok.'));
            }
          });
        }
      );
      req.on('error', () => {
        if (remaining > 0) {
          setTimeout(() => attempt(remaining - 1), 150);
        } else {
          reject(new Error('Timed out waiting for C HTTP server.'));
        }
      });
    };
    attempt(retries);
  });
}

async function startCBackend(): Promise<void> {
  ensureCBackendCompiled();
  cServerProcess = spawn(
    C_BINARY_PATH,
    [
      '--port',
      String(C_BACKEND_PORT),
      '--data-dir',
      DATA_DIR,
      '--frontend-dir',
      FRONTEND_DIR,
    ],
    { stdio: 'inherit' }
  );

  cServerProcess.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[C Backend] Exited unexpectedly with code ${code}`);
    }
  });

  await waitForCServer();
  console.log(`[C Backend] Listening on http://127.0.0.1:${C_BACKEND_PORT}`);
}

const PROJECT_FILE_PATHS = [
  'backend/main.c',
  'backend/account.h',
  'backend/account.c',
  'backend/banking.h',
  'backend/banking.c',
  'frontend/index.html',
  'frontend/style.css',
  'frontend/script.js',
  'data/accounts.csv',
  'data/transactions.csv',
  'start.bat',
  'README.md',
];

async function startServer() {
  await startCBackend();

  const app = express();

  app.get('/api/project-files', (_req, res) => {
    try {
      const files = PROJECT_FILE_PATHS.map((relPath) => {
        const fullPath = path.join(PROJECT_DIR, relPath);
        const content = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf-8') : '';
        return {
          path: `Bank_Management_System/${relPath}`,
          relativePath: relPath,
          content,
        };
      });
      res.json({ success: true, files });
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Failed to read project files.',
      });
    }
  });

  // Proxy all other /api/* requests straight to the compiled C HTTP server
  app.use('/api', (req, res) => {
    const targetUrl = `/api${req.url}`;
    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: C_BACKEND_PORT,
        path: targetUrl,
        method: req.method,
        headers: {
          ...req.headers,
          host: `127.0.0.1:${C_BACKEND_PORT}`,
        },
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
      }
    );

    proxyReq.on('error', (err) => {
      res.status(502).json({
        success: false,
        error: `C backend connection error: ${err.message}`,
      });
    });

    req.pipe(proxyReq, { end: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(APP_PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${APP_PORT}`);
  });

  const cleanup = () => {
    if (cServerProcess && !cServerProcess.killed) {
      cServerProcess.kill('SIGTERM');
    }
    server.close();
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
