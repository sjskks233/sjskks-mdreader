const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const MD_EXT = /\.(md|markdown|mdx|txt)$/i;
const IGNORED_DIRS = new Set(['node_modules', '.git', '.obsidian', 'dist', 'build', '.next', 'release', 'android']);

let mainWindow = null;
let pendingLaunchPaths = [];

function extractMarkdownArgs(argv) {
  const paths = [];
  for (const arg of argv.slice(1)) {
    if (!arg || arg.startsWith('-')) continue;
    try {
      const resolved = path.resolve(arg);
      if (MD_EXT.test(resolved) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        paths.push(resolved);
      }
    } catch {
      // ignore invalid paths
    }
  }
  return paths;
}

function readDiskDoc(filePath, baseDir = '') {
  const stat = fs.statSync(filePath);
  if (stat.size > 4 * 1024 * 1024) return null;
  const content = fs.readFileSync(filePath, 'utf8');
  const fileName = path.basename(filePath);
  const relPath = baseDir ? path.relative(baseDir, filePath).replace(/\\/g, '/') : fileName;
  return {
    id: `disk:${filePath}`,
    title: fileName.replace(MD_EXT, '') || '未命名文档',
    path: relPath,
    diskPath: filePath,
    content,
    updatedAt: stat.mtimeMs || Date.now(),
    source: 'folder',
    dirty: false,
  };
}

function scanDirectory(rootDir) {
  const docs = [];
  function walk(dir, depth) {
    if (depth > 5 || docs.length >= 300) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (docs.length >= 300) break;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && !IGNORED_DIRS.has(entry.name)) {
          walk(full, depth + 1);
        }
      } else if (entry.isFile() && MD_EXT.test(entry.name)) {
        try {
          const doc = readDiskDoc(full, rootDir);
          if (doc) docs.push(doc);
        } catch {
          // skip unreadable file
        }
      }
    }
  }
  walk(rootDir, 0);
  docs.sort((a, b) => b.updatedAt - a.updatedAt);
  return docs;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  pendingLaunchPaths = extractMarkdownArgs(process.argv);

  app.on('second-instance', (_event, argv) => {
    const incoming = extractMarkdownArgs(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (incoming.length > 0) {
        const docs = incoming.map((p) => readDiskDoc(p)).filter(Boolean);
        if (docs.length > 0) {
          mainWindow.webContents.send('desktop:open-files', docs);
        }
      }
    }
  });
}

function createMainWindow() {
  const iconPath = path.join(__dirname, '../build/icon.ico');
  mainWindow = new BrowserWindow({
    title: 'sjskks mdreader',
    width: 1280,
    height: 840,
    minWidth: 720,
    minHeight: 540,
    backgroundColor: '#fafaf8',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open external links cleanly in the system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith('http://127.0.0.1:')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // IPC: Open one or more .md files natively
  ipcMain.handle('desktop:openFiles', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '打开 Markdown 文档',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Markdown 文档', extensions: ['md', 'markdown', 'mdx', 'txt'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    });
    if (res.canceled || res.filePaths.length === 0) return [];
    return res.filePaths.map((p) => readDiskDoc(p)).filter(Boolean);
  });

  // IPC: Mount native OS folder
  ipcMain.handle('desktop:openFolder', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择本地 Markdown 文件夹',
      properties: ['openDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const folderPath = res.filePaths[0];
    const docs = scanDirectory(folderPath);
    return { folderName: path.basename(folderPath), docs };
  });

  // IPC: Write directly back to disk
  ipcMain.handle('desktop:writeFile', async (_event, diskPath, content) => {
    if (typeof diskPath !== 'string' || !MD_EXT.test(diskPath)) return false;
    fs.writeFileSync(diskPath, String(content), 'utf8');
    return true;
  });

  // IPC: Native Save As dialog
  ipcMain.handle('desktop:saveAs', async (_event, suggestedName, content) => {
    const res = await dialog.showSaveDialog(mainWindow, {
      title: '另存为 Markdown 文档',
      defaultPath: suggestedName || 'note.md',
      filters: [{ name: 'Markdown 文档', extensions: ['md'] }],
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, String(content), 'utf8');
    return res.filePath;
  });

  // IPC: Retrieve files passed via OS double-click / CLI arguments
  ipcMain.handle('desktop:getPendingFiles', async () => {
    const docs = pendingLaunchPaths.map((p) => readDiskDoc(p)).filter(Boolean);
    pendingLaunchPaths = [];
    return docs;
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
