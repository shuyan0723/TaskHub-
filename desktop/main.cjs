const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
};

function resolveWebRoot() {
  if (process.env.BOOKHUB_WEB_DIR) {
    return path.resolve(process.env.BOOKHUB_WEB_DIR);
  }
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'web');
  }
  return path.join(__dirname, '..', 'frontend', 'dist-electron');
}

function startStaticServer(root) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relative = decodeURIComponent(requestUrl.pathname);
        if (relative === '/') {
          relative = '/index.html';
        }
        let filePath = path.resolve(root, '.' + relative);
        if (!filePath.startsWith(root + path.sep) && filePath !== root) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          if (path.extname(relative)) {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
          // Expo Router history fallback for app routes.
          filePath = path.join(root, 'index.html');
        }
        if (!fs.existsSync(filePath)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const stat = fs.statSync(filePath);
        const headers = {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Content-Length': stat.size,
          'Cache-Control': 'no-cache',
        };
        if (req.method === 'HEAD') {
          res.writeHead(200, headers);
          res.end();
          return;
        }
        res.writeHead(200, headers);
        fs.createReadStream(filePath).pipe(res);
      } catch (error) {
        res.writeHead(500);
        res.end('Internal server error');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function openExternalLinks(window) {
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    const currentOrigin = window.webContents.getURL().startsWith('http://127.0.0.1:')
      ? new URL(window.webContents.getURL()).origin
      : null;
    if (currentOrigin && !url.startsWith(currentOrigin + '/') && !url.startsWith(currentOrigin)) {
      if (/^https?:\/\//i.test(url)) {
        event.preventDefault();
        void shell.openExternal(url);
      }
    }
  });
}

async function createWindow() {
  const webRoot = resolveWebRoot();
  if (!fs.existsSync(path.join(webRoot, 'index.html'))) {
    throw new Error(`找不到前端构建产物：${webRoot}`);
  }
  const port = await startStaticServer(webRoot);
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'BookHub',
    backgroundColor: '#0f172a',
    icon: path.join(webRoot, 'favicon.ico'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  openExternalLinks(window);
  window.once('ready-to-show', () => window.show());
  await window.loadURL(`http://127.0.0.1:${port}/`);
}

app.whenReady().then(async () => {
  app.setAppUserModelId('com.shuyan.bookhub');
  try {
    await createWindow();
  } catch (error) {
    console.error(error);
    app.quit();
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
