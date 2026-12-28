import type { MarkdownDoc } from '../types';

// Unified local file & folder bridge:
// - Uses native Electron IPC (window.sjskksDesktop) when running inside Windows Desktop App
// - Falls back seamlessly to Web File System Access API on desktop browsers / File input on mobile

interface DirHandleLike {
  name: string;
  entries(): AsyncIterable<[string, FileHandleLike | DirHandleLike]>;
  kind: 'directory';
}

interface FileHandleLike {
  name: string;
  kind: 'file';
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: string): Promise<void>;
    close(): Promise<void>;
  }>;
}

const fileHandleMap = new Map<string, FileHandleLike>();

export function supportsLocalFolderMount(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.sjskksDesktop?.isElectron || 'showDirectoryPicker' in window);
}

const IGNORED_DIRS = new Set(['node_modules', '.git', '.obsidian', 'dist', 'build', '.next']);
const MD_EXT = /\.(md|markdown|mdx|txt)$/i;

export async function openNativeDesktopFiles(): Promise<MarkdownDoc[] | null> {
  if (!window.sjskksDesktop?.isElectron) return null;
  return window.sjskksDesktop.openFiles();
}

export async function mountLocalFolder(): Promise<{ folderName: string; docs: MarkdownDoc[] } | null> {
  if (window.sjskksDesktop?.isElectron) {
    return window.sjskksDesktop.openFolder();
  }

  const picker = (window as unknown as { showDirectoryPicker?: () => Promise<DirHandleLike> })
    .showDirectoryPicker;
  if (!picker) {
    throw new Error('当前浏览器不支持挂载本地文件夹，请使用拖入或打开单个 .md 文件');
  }

  const root = await picker();
  const docs: MarkdownDoc[] = [];

  async function walk(dir: DirHandleLike, prefix: string, depth: number) {
    if (depth > 4 || docs.length >= 200) return;
    for await (const [name, handle] of dir.entries()) {
      if (docs.length >= 200) break;
      if (handle.kind === 'directory') {
        if (!name.startsWith('.') && !IGNORED_DIRS.has(name)) {
          await walk(handle, prefix ? `${prefix}/${name}` : name, depth + 1);
        }
      } else if (MD_EXT.test(name)) {
        const file = await handle.getFile();
        if (file.size > 2_500_000) continue;
        const content = await file.text();
        const relPath = prefix ? `${prefix}/${name}` : name;
        const id = `folder:${root.name}/${relPath}`;
        fileHandleMap.set(id, handle);
        docs.push({
          id,
          title: name.replace(MD_EXT, ''),
          path: relPath,
          content,
          updatedAt: file.lastModified || Date.now(),
          source: 'folder',
          dirty: false,
        });
      }
    }
  }

  await walk(root, '', 0);
  docs.sort((a, b) => b.updatedAt - a.updatedAt);
  return { folderName: root.name, docs };
}

export async function writeLocalFolderDoc(doc: MarkdownDoc): Promise<boolean> {
  if (window.sjskksDesktop?.isElectron && doc.diskPath) {
    return window.sjskksDesktop.writeFile(doc.diskPath, doc.content);
  }
  const handle = fileHandleMap.get(doc.id);
  if (!handle) return false;
  const writable = await handle.createWritable();
  await writable.write(doc.content);
  await writable.close();
  return true;
}

export async function readDroppedFile(file: File): Promise<MarkdownDoc> {
  const content = await file.text();
  const cleanTitle = file.name.replace(MD_EXT, '') || '未命名文档';
  return {
    id: `local:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    path: file.name.endsWith('.md') ? file.name : `${cleanTitle}.md`,
    content,
    updatedAt: file.lastModified || Date.now(),
    source: 'local',
    dirty: false,
  };
}
