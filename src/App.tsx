import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Columns2,
  FolderOpen,
  Github,
  ListTree,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Moon,
  Palette,
  PanelLeft,
  Plus,
  Save,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { MarkdownCanvas } from './components/MarkdownCanvas';
import { EditorPane } from './components/EditorPane';
import {
  AppearanceModal,
  IosInstallModal,
  MobileTocModal,
  SearchModal,
  SyncModal,
} from './components/Modals';
import { parseMarkdown } from './lib/markdown';
import {
  loadActiveDocId,
  loadDocs,
  loadGitHubConfig,
  loadSettings,
  saveActiveDocId,
  saveDocs,
  saveGitHubConfig,
  saveSettings,
} from './lib/storage';
import {
  mountLocalFolder,
  openNativeDesktopFiles,
  readDroppedFile,
  writeLocalFolderDoc,
} from './lib/local-folder';
import type { BeforeInstallPromptEvent } from './lib/pwa';
import { pullFromGitHub, pushDocToGitHub } from './lib/github-sync';
import {
  THEMES,
  type GitHubSyncConfig,
  type MarkdownDoc,
  type ReaderSettings,
  type ThemeId,
  type ViewMode,
} from './types';

function withViewTransition(fn: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => void;
  };
  if (typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(fn);
  } else {
    fn();
  }
}

export default function App() {
  const [docs, setDocs] = useState<MarkdownDoc[]>(() => loadDocs());
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = loadActiveDocId();
    return saved || '';
  });
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());
  const [viewMode, setViewMode] = useState<ViewMode>('read');
  const [desktopSidebar, setDesktopSidebar] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mountedFolderName, setMountedFolderName] = useState('');

  // Modals
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [ghConfig, setGhConfig] = useState<GitHubSyncConfig>(() => loadGitHubConfig());

  // Reading UX states
  const [activeHeading, setActiveHeading] = useState('');
  const [toast, setToast] = useState('');
  const [dragging, setDragging] = useState(false);
  const [bgReady, setBgReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const isElectron = Boolean(window.sjskksDesktop?.isElectron);
  const [zoomFactor, setZoomFactor] = useState(1);

  const showIosInstallHint = useMemo(() => {
    if (isElectron || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    return isIos && !isStandalone;
  }, [isElectron]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const backToTopRef = useRef<HTMLButtonElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const activeHeadingRef = useRef('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Sliding pill mode indicator refs
  const modeWrapRef = useRef<HTMLDivElement | null>(null);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Sliding TOC indicator rail refs
  const tocNavRef = useRef<HTMLElement | null>(null);
  const [tocBar, setTocBar] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 0,
    ready: false,
  });

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeId) || docs[0],
    [docs, activeId]
  );

  // Defer markdown re-parsing on rapid edits so split-screen typing stays 120fps on 300-formula docs
  const deferredContent = useDeferredValue(activeDoc?.content || '');
  const parsed = useMemo(
    () => parseMarkdown(deferredContent),
    [deferredContent]
  );

  const isDarkTheme = useMemo(
    () => THEMES.find((t) => t.id === settings.theme)?.dark ?? false,
    [settings.theme]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2400);
  }, []);

  // Sync DaisyUI data-theme, meta theme-color (iOS/PWA), and native Android status/nav bar appearance
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    saveSettings(settings);
    const themeMeta = THEMES.find((t) => t.id === settings.theme);
    const barColor = themeMeta?.barColor || '#ffffff';
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.content = barColor;
    }
    window.AndroidSystemBars?.setAppearance(barColor, Boolean(themeMeta?.dark));
  }, [settings]);

  // Lazy load SiliconScale bg-blur.mp4 only in glass mode
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (settings.theme === 'sjskks-glass') {
      if (!v.getAttribute('src')) {
        v.setAttribute('src', './bg-blur.mp4');
        v.load();
      }
      if (v.readyState >= 2) setBgReady(true);
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [settings.theme]);

  // Debounced document persistence (plus immediate flush on window close) so typing stays 120fps
  const docsRef = useRef(docs);
  docsRef.current = docs;
  useEffect(() => {
    const timer = window.setTimeout(() => saveDocs(docs), 350);
    return () => window.clearTimeout(timer);
  }, [docs]);
  useEffect(() => {
    const flush = () => saveDocs(docsRef.current);
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  useEffect(() => {
    if (activeDoc?.id) saveActiveDocId(activeDoc.id);
  }, [activeDoc?.id]);

  // Sync sliding pill indicator geometry
  useEffect(() => {
    if (viewMode === 'focus') return;
    const sync = () => {
      const wrap = modeWrapRef.current;
      if (!wrap) return;
      const btn = wrap.querySelector<HTMLButtonElement>(`[data-mode="${viewMode}"]`);
      if (!btn) return;
      setPillStyle({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    const raf = requestAnimationFrame(sync);
    window.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sync);
    };
  }, [viewMode]);

  // Passive native scroll listener for GPU-only scaleX progress bar (ZERO layout queries, ZERO React re-renders)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateBar = () => {
      scrollRafRef.current = null;
      const maxScroll = el.scrollHeight - el.clientHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (backToTopRef.current) {
        backToTopRef.current.classList.toggle('visible', el.scrollTop > 420);
      }
    };

    const onScroll = () => {
      if (scrollRafRef.current === null) {
        scrollRafRef.current = requestAnimationFrame(updateBar);
      }
    };

    updateBar();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [activeDoc?.id, viewMode]);

  // IntersectionObserver for active TOC heading tracking (zero getBoundingClientRect loops on scroll!)
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || viewMode !== 'read' || parsed.headings.length === 0) return;

    activeHeadingRef.current = parsed.headings[0].id;
    setActiveHeading(parsed.headings[0].id);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (id && id !== activeHeadingRef.current) {
              activeHeadingRef.current = id;
              setActiveHeading(id);
            }
          }
        }
      },
      {
        root,
        rootMargin: '-8% 0px -76% 0px',
        threshold: 0,
      }
    );

    const nodes: Element[] = [];
    for (const h of parsed.headings) {
      const node = document.getElementById(h.id);
      if (node) {
        observer.observe(node);
        nodes.push(node);
      }
    }

    return () => {
      nodes.forEach((n) => observer.unobserve(n));
      observer.disconnect();
    };
  }, [activeDoc?.id, parsed.headings, viewMode]);

  // Smoothly slide the active indicator bar along the right TOC rail
  useEffect(() => {
    const nav = tocNavRef.current;
    if (!nav || !activeHeading) return;
    const btn = nav.querySelector<HTMLButtonElement>(`[data-toc-id="${CSS.escape(activeHeading)}"]`);
    if (!btn) {
      setTocBar((prev) => ({ ...prev, ready: false }));
      return;
    }
    setTocBar({ top: btn.offsetTop + 4, height: Math.max(14, btn.offsetHeight - 8), ready: true });
  }, [activeHeading, parsed.headings, viewMode]);

  // Document mutations
  const updateActiveDoc = useCallback(
    (patch: Partial<MarkdownDoc>) => {
      if (!activeDoc) return;
      setDocs((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id
            ? { ...d, ...patch, updatedAt: Date.now(), dirty: true }
            : d
        )
      );
    },
    [activeDoc]
  );

  const handleSave = useCallback(async () => {
    if (!activeDoc) return;
    if (activeDoc.source === 'folder') {
      try {
        const ok = await writeLocalFolderDoc(activeDoc);
        if (ok) {
          setDocs((prev) =>
            prev.map((d) => (d.id === activeDoc.id ? { ...d, dirty: false } : d))
          );
          showToast('已直接写入本地磁盘文件');
          return;
        }
      } catch {
        showToast('写入本地文件失败，请检查权限');
        return;
      }
    }
    setDocs((prev) =>
      prev.map((d) => (d.id === activeDoc.id ? { ...d, dirty: false } : d))
    );
    showToast('已保存到本地工作区');
  }, [activeDoc, showToast]);

  const handleCreateNew = () => {
    const id = `local:${Date.now()}`;
    const doc: MarkdownDoc = {
      id,
      title: '未命名笔记',
      path: `未命名笔记-${new Date().toISOString().slice(0, 10)}.md`,
      content: `# 未命名笔记\n\n开始记录你的想法…\n`,
      updatedAt: Date.now(),
      source: 'local',
      dirty: false,
    };
    setDocs((prev) => [doc, ...prev]);
    setActiveId(id);
    setViewMode('split');
    setMobileDrawerOpen(false);
    showToast('已新建空白文档');
  };

  const handleDeleteDoc = (id: string) => {
    setDocs((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((d) => d.id !== id);
      if (id === activeId && next[0]) setActiveId(next[0].id);
      return next;
    });
    showToast('已从列表移除');
  };

  // Interactive checkbox toggling right inside Read mode
  const handleToggleTask = useCallback(
    (taskIndex: number) => {
      if (!activeDoc) return;
      let count = 0;
      const updated = activeDoc.content.replace(
        /^(\s*[-*+]\s+\[)([ xX])(\])/gm,
        (match, pre: string, state: string, post: string) => {
          if (count++ === taskIndex) {
            return `${pre}${state === ' ' ? 'x' : ' '}${post}`;
          }
          return match;
        }
      );
      if (updated !== activeDoc.content) {
        updateActiveDoc({ content: updated });
      }
    },
    [activeDoc, updateActiveDoc]
  );

  // Listen for PWA beforeinstallprompt, OS LaunchQueue, and Electron double-clicked .md files
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    const mergeOpenedDocs = (opened: MarkdownDoc[]) => {
      if (!opened || opened.length === 0) return;
      setDocs((prev) => {
        const ids = new Set(opened.map((d) => d.id));
        return [...opened, ...prev.filter((d) => !ids.has(d.id))];
      });
      setActiveId(opened[0].id);
      showToast(`已打开 ${opened[0].title}`);
    };

    let unsubDesktop: (() => void) | undefined;
    if (window.sjskksDesktop?.isElectron) {
      window.sjskksDesktop.getPendingFiles().then(mergeOpenedDocs).catch(() => {});
      unsubDesktop = window.sjskksDesktop.onOpenFiles(mergeOpenedDocs);
    }

    // Web PWA File Handling API (LaunchQueue)
    const lq = (window as unknown as {
      launchQueue?: { setConsumer: (cb: (params: { files?: { getFile: () => Promise<File> }[] }) => void) => void };
    }).launchQueue;
    if (lq?.setConsumer) {
      lq.setConsumer(async (params) => {
        if (!params.files || params.files.length === 0) return;
        const loaded: MarkdownDoc[] = [];
        for (const handle of params.files) {
          const f = await handle.getFile();
          loaded.push(await readDroppedFile(f));
        }
        mergeOpenedDocs(loaded);
      });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      unsubDesktop?.();
    };
  }, [showToast]);

  // Desktop Electron full-page browser zoom (Ctrl+Wheel, Ctrl+/-, Ctrl+0, navbar pill)
  useEffect(() => {
    const desktop = window.sjskksDesktop;
    if (!desktop?.isElectron) return;

    desktop.getZoom().then((z) => {
      if (typeof z === 'number' && Number.isFinite(z)) setZoomFactor(z);
    }).catch(() => {});

    const unsubZoom = desktop.onZoomChanged((factor) => {
      setZoomFactor(factor);
      const pct = Math.round(factor * 100);
      showToast(pct === 100 ? '页面缩放已重置 · 100%' : `页面缩放 · ${pct}%`);
    });

    let lastWheelAt = 0;
    let deltaAccum = 0;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelAt > 240) deltaAccum = 0;
      deltaAccum += e.deltaY;
      if (Math.abs(deltaAccum) < 24 || now - lastWheelAt < 75) return;
      const dir = deltaAccum < 0 ? 1 : -1;
      deltaAccum = 0;
      lastWheelAt = now;
      if (dir > 0) {
        desktop.zoomIn().catch(() => {});
      } else {
        desktop.zoomOut().catch(() => {});
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      unsubZoom();
      window.removeEventListener('wheel', onWheel);
    };
  }, [showToast]);

  // Open single .md file (native dialog in Electron, file input on web/mobile)
  const handleOpenFileClick = async () => {
    if (window.sjskksDesktop?.isElectron) {
      const opened = await openNativeDesktopFiles();
      if (opened && opened.length > 0) {
        setDocs((prev) => {
          const ids = new Set(opened.map((d) => d.id));
          return [...opened, ...prev.filter((d) => !ids.has(d.id))];
        });
        setActiveId(opened[0].id);
        setMobileDrawerOpen(false);
        showToast(`已打开 ${opened.length} 份文档`);
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('已开始安装 sjskks mdreader');
    }
  };

  // Open single .md file from input / drag-drop
  const handleFileInput = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded: MarkdownDoc[] = [];
    for (const f of Array.from(files)) {
      if (/\.(md|markdown|mdx|txt)$/i.test(f.name) || f.type.startsWith('text/')) {
        loaded.push(await readDroppedFile(f));
      }
    }
    if (loaded.length > 0) {
      setDocs((prev) => [...loaded, ...prev]);
      setActiveId(loaded[0].id);
      setMobileDrawerOpen(false);
      showToast(`已打开 ${loaded.length} 份文档`);
    }
  };

  // Mount real desktop local folder
  const handleMountFolder = async () => {
    try {
      const result = await mountLocalFolder();
      if (!result) return;
      const { folderName, docs: folderDocs } = result;
      if (folderDocs.length === 0) {
        showToast('该目录下未找到 .md 文档');
        return;
      }
      setMountedFolderName(folderName);
      setDocs((prev) => [...folderDocs, ...prev.filter((d) => d.source !== 'folder')]);
      setActiveId(folderDocs[0].id);
      setMobileDrawerOpen(false);
      showToast(`已挂载「${folderName}」(${folderDocs.length} 份文档)`);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        showToast((err as Error)?.message || '无法挂载文件夹');
      }
    }
  };

  // GitHub Pull / Push
  const handlePullGitHub = async () => {
    saveGitHubConfig(ghConfig);
    setSyncBusy(true);
    try {
      const remoteDocs = await pullFromGitHub(ghConfig);
      if (remoteDocs.length === 0) {
        showToast('仓库该路径下未找到 .md 文件');
      } else {
        setDocs((prev) => [...remoteDocs, ...prev.filter((d) => d.source !== 'github')]);
        setActiveId(remoteDocs[0].id);
        setSyncOpen(false);
        showToast(`已从 GitHub 拉取 ${remoteDocs.length} 份文档`);
      }
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePushGitHub = async () => {
    if (!activeDoc) return;
    saveGitHubConfig(ghConfig);
    setSyncBusy(true);
    try {
      const { sha, path } = await pushDocToGitHub(ghConfig, activeDoc);
      setDocs((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id ? { ...d, sha, path, source: 'github', dirty: false } : d
        )
      );
      showToast(`已推送「${activeDoc.title}」到 GitHub`);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setSyncBusy(false);
    }
  };

  const handleExportMd = async () => {
    if (!activeDoc) return;
    const defaultName = activeDoc.path.endsWith('.md')
      ? activeDoc.path.split('/').pop() || `${activeDoc.title}.md`
      : `${activeDoc.title}.md`;

    if (window.sjskksDesktop?.isElectron) {
      const savedPath = await window.sjskksDesktop.saveAs(defaultName, activeDoc.content);
      if (savedPath) showToast('已另存为本地 Markdown 文件');
      return;
    }

    const blob = new Blob([activeDoc.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('已导出 Markdown 文件');
  };

  // Cycle the 3 signature SiliconScale themes quickly from navbar
  const cycleQuickTheme = () => {
    const order: ThemeId[] = ['sjskks-ivory', 'sjskks-glass', 'sjskks-obsidian'];
    const idx = order.indexOf(settings.theme);
    const next = order[(idx + 1) % order.length];
    withViewTransition(() => setSettings((s) => ({ ...s, theme: next })));
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        withViewTransition(() => setViewMode('read'));
      } else if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        withViewTransition(() => setViewMode('split'));
      } else if ((e.ctrlKey || e.metaKey) && e.key === '3') {
        e.preventDefault();
        withViewTransition(() => setViewMode('focus'));
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (appearanceOpen) setAppearanceOpen(false);
        else if (syncOpen) setSyncOpen(false);
        else if (tocOpen) setTocOpen(false);
        else if (iosInstallOpen) setIosInstallOpen(false);
        else if (viewMode === 'focus') withViewTransition(() => setViewMode('read'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave, searchOpen, appearanceOpen, syncOpen, tocOpen, iosInstallOpen, viewMode]);

  // Global drag-and-drop .md files
  useEffect(() => {
    let depth = 0;
    const onEnter = (e: DragEvent) => {
      e.preventDefault();
      depth++;
      setDragging(true);
    };
    const onOver = (e: DragEvent) => e.preventDefault();
    const onLeave = () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setDragging(false);
      handleFileInput(e.dataTransfer?.files || null);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quickThemeIcon =
    settings.theme === 'sjskks-glass'
      ? Sparkles
      : isDarkTheme
        ? Moon
        : Sun;
  const QuickThemeIcon = quickThemeIcon;

  return (
    <div className="app-shell relative min-h-screen bg-base-200 text-base-content">
      {/* Reused SiliconScale Blurred Video Background (only active in Glass theme) */}
      <video
        ref={videoRef}
        className={`glass-video-bg${bgReady ? ' ready' : ''}`}
        muted
        loop
        playsInline
        preload="none"
        onCanPlay={() => setBgReady(true)}
      />

      {/* Hairline Reading Progress (GPU transform: scaleX) */}
      <div ref={progressBarRef} className="reading-progress" />

      {/* Hidden File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
        multiple
        hidden
        onChange={(e) => {
          handleFileInput(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Drag & Drop Overlay */}
      {dragging && (
        <div className="fixed inset-0 z-50 bg-base-200/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="rounded-3xl border-2 border-dashed border-primary bg-base-100/90 px-12 py-10 text-center shadow-2xl">
            <Upload className="w-9 h-9 text-primary mx-auto mb-3" />
            <div className="text-base font-semibold">松手即刻打开 Markdown 文档</div>
            <div className="text-xs text-base-content/50 mt-1">支持 .md · .markdown · .txt</div>
          </div>
        </div>
      )}

      {/* Main DaisyUI v5 Responsive Drawer Shell */}
      <div
        className={`drawer relative z-10 h-dvh overflow-hidden ${
          desktopSidebar && viewMode !== 'focus' ? 'lg:drawer-open' : ''
        }`}
      >
        <input
          id="md-drawer"
          type="checkbox"
          className="drawer-toggle"
          checked={mobileDrawerOpen}
          onChange={(e) => setMobileDrawerOpen(e.target.checked)}
        />

        {/* Workspace Column */}
        <div className="drawer-content flex flex-col h-dvh overflow-hidden">
          {/* Minimalist Sticky Navbar (Hidden in Focus Mode) */}
          {viewMode !== 'focus' && (
            <header className="no-print glass-surface safe-header shrink-0 px-3 sm:px-5 flex items-center justify-between gap-2 border-b border-base-content/8 bg-base-100 z-20">
              {/* Left: Sidebar Toggle + Current Title */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <label
                  htmlFor="md-drawer"
                  aria-label="打开文档列表"
                  className="btn btn-ghost btn-sm btn-square lg:hidden"
                >
                  <Menu className="w-4 h-4" />
                </label>
                <button
                  type="button"
                  onClick={() => setDesktopSidebar((v) => !v)}
                  title={desktopSidebar ? '收起侧栏' : '展开侧栏'}
                  className="hidden lg:inline-flex btn btn-ghost btn-sm btn-square text-base-content/65 hover:text-base-content"
                >
                  <PanelLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0 flex items-center gap-2">
                  <div className="breadcrumbs hidden lg:block text-xs py-0 max-w-[300px]">
                    <ul>
                      {!desktopSidebar && (
                        <li className="font-semibold text-base-content/75">
                          <span className="status status-accent status-xs mr-1.5" />
                          sjskks
                        </li>
                      )}
                      {mountedFolderName && activeDoc?.source === 'folder' && (
                        <li className="text-base-content/45 truncate max-w-[110px]">
                          {mountedFolderName}
                        </li>
                      )}
                      <li className="font-medium text-base-content/90 truncate">
                        {activeDoc?.title}
                      </li>
                    </ul>
                  </div>
                  <span className="lg:hidden text-sm font-medium truncate text-base-content/85">
                    {activeDoc?.title}
                  </span>
                </div>
              </div>

              {/* Center: SiliconScale Sliding Pill Mode Switcher */}
              <div
                ref={modeWrapRef}
                className="hidden md:inline-flex pill-tabs bg-base-200/90 border border-base-content/8"
              >
                {pillStyle.ready && (
                  <span
                    className="pill-indicator bg-base-100 shadow-xs border border-base-content/6"
                    style={{
                      transform: `translateX(${pillStyle.left - 3}px)`,
                      width: `${pillStyle.width}px`,
                    }}
                  />
                )}
                {(
                  [
                    ['read', '阅读', BookOpen],
                    ['split', '分屏', Columns2],
                    ['focus', '专注', Maximize2],
                  ] as const
                ).map(([m, label, Icon]) => {
                  const active = viewMode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-mode={m}
                      onClick={() => withViewTransition(() => setViewMode(m))}
                      className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors cursor-pointer ${
                        active ? 'text-base-content' : 'text-base-content/55 hover:text-base-content'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Restrained Icon Actions */}
              <div className="flex items-center justify-end gap-1 flex-1">
                {activeDoc?.dirty && (
                  <button
                    type="button"
                    onClick={handleSave}
                    title="保存 (Ctrl+S)"
                    className="btn btn-xs btn-primary rounded-full gap-1 px-2.5"
                  >
                    <Save className="w-3 h-3" />
                    <span className="hidden sm:inline">保存</span>
                  </button>
                )}
                {isElectron && (
                  <div
                    className="hidden sm:inline-flex items-center h-7 rounded-full bg-base-200/80 border border-base-content/8 px-0.5 mr-0.5"
                    title="全页缩放（Ctrl + 滚轮 / Ctrl + +/- / Ctrl + 0）"
                  >
                    <button
                      type="button"
                      onClick={() => window.sjskksDesktop?.zoomOut()}
                      disabled={zoomFactor <= 0.51}
                      title="缩小页面 (Ctrl+-)"
                      className="w-6 h-6 inline-flex items-center justify-center rounded-full text-base-content/60 hover:text-base-content hover:bg-base-100/80 disabled:opacity-30 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => window.sjskksDesktop?.zoomReset()}
                      title="点击重置为 100% (Ctrl+0)"
                      className={`px-1.5 h-6 text-[11px] font-mono tabular-nums rounded-full transition-colors cursor-pointer ${
                        Math.round(zoomFactor * 100) !== 100
                          ? 'text-primary font-semibold hover:bg-base-100/80'
                          : 'text-base-content/60 hover:text-base-content hover:bg-base-100/80'
                      }`}
                    >
                      {Math.round(zoomFactor * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => window.sjskksDesktop?.zoomIn()}
                      disabled={zoomFactor >= 2.99}
                      title="放大页面 (Ctrl++)"
                      className="w-6 h-6 inline-flex items-center justify-center rounded-full text-base-content/60 hover:text-base-content hover:bg-base-100/80 disabled:opacity-30 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                )}
                {parsed.headings.length >= 2 && viewMode === 'read' && (
                  <button
                    type="button"
                    onClick={() => setTocOpen(true)}
                    title="目录大纲"
                    className="xl:hidden btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content"
                  >
                    <ListTree className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={cycleQuickTheme}
                  title="快速切换：暖白 / 流光玻璃 / 深邃曜黑"
                  className="btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content"
                >
                  <QuickThemeIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAppearanceOpen(true)}
                  title="阅读主题、字号与导出"
                  className="btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content"
                >
                  <Palette className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSyncOpen(true)}
                  title="GitHub 双端同步"
                  className="hidden sm:inline-flex btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content"
                >
                  <Github className="w-4 h-4" />
                </button>
              </div>
            </header>
          )}

          {/* Floating Exit Focus Pill */}
          {viewMode === 'focus' && (
            <button
              type="button"
              onClick={() => withViewTransition(() => setViewMode('read'))}
              title="退出专注模式 (Esc)"
              className="no-print safe-focus-exit fixed right-5 z-30 btn btn-xs rounded-full glass-surface bg-base-100/85 border border-base-content/12 text-base-content/70 hover:text-base-content gap-1.5 shadow-sm"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              退出专注
            </button>
          )}

          {/* Zero-rerender Floating Back-to-Top Button */}
          <button
            ref={backToTopRef}
            type="button"
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="no-print back-to-top-fab btn btn-circle btn-sm bg-base-100/95 border border-base-content/12 text-base-content/70 hover:text-primary shadow-md"
          >
            <ArrowUp className="w-4 h-4" />
          </button>

          {/* Main Content Scroll Area (Dedicated GPU Compositor Layer) */}
          <div
            ref={scrollContainerRef}
            className="md-scroll-viewport flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-8 pb-24 md:pb-12"
          >
            {activeDoc && viewMode === 'split' ? (
              <div className="mx-auto max-w-[1440px] grid grid-cols-1 md:grid-cols-2 gap-5 min-h-[calc(100vh-8rem)]">
                <div className="min-h-[60vh] md:h-[calc(100vh-7.5rem)] md:sticky md:top-0">
                  <EditorPane
                    doc={activeDoc}
                    onChangeTitle={(title) => updateActiveDoc({ title })}
                    onChangeContent={(content) => updateActiveDoc({ content })}
                    onSave={handleSave}
                  />
                </div>
                <div className="hidden md:block">
                  <MarkdownCanvas
                    doc={activeDoc}
                    parsed={parsed}
                    settings={{ ...settings, width: 'wide' }}
                    isDarkTheme={isDarkTheme}
                    onToggleTask={handleToggleTask}
                    onToast={showToast}
                  />
                </div>
              </div>
            ) : (
              activeDoc && (
                <div className="mx-auto max-w-[1260px] flex items-start justify-center gap-8">
                  <div className="flex-1 min-w-0">
                    <MarkdownCanvas
                      doc={activeDoc}
                      parsed={parsed}
                      settings={settings}
                      isDarkTheme={isDarkTheme}
                      onToggleTask={handleToggleTask}
                      onToast={showToast}
                    />
                  </div>

                  {/* Minimalist Floating Right TOC Outline with Smooth Sliding Teal Rail */}
                  {viewMode === 'read' && parsed.headings.length >= 2 && (
                    <aside className="no-print hidden xl:block w-52 shrink-0 sticky top-4 pt-2">
                      <div className="text-[10.5px] font-semibold uppercase tracking-widest text-base-content/40 mb-3 px-2.5">
                        目录大纲
                      </div>
                      <nav ref={tocNavRef} className="toc-rail space-y-0.5 border-l border-base-content/10">
                        {tocBar.ready && (
                          <span
                            className="toc-active-bar"
                            style={{
                              transform: `translateY(${tocBar.top}px)`,
                              height: `${tocBar.height}px`,
                            }}
                          />
                        )}
                        {parsed.headings.map((h) => {
                          const isCurrent = activeHeading === h.id;
                          return (
                            <button
                              key={h.id}
                              type="button"
                              data-toc-id={h.id}
                              onClick={() => scrollToHeading(h.id)}
                              style={{ paddingLeft: `${(h.level - 1) * 12 + 12}px` }}
                              className={`block w-full text-left py-1 pr-2 text-xs truncate transition-colors duration-200 cursor-pointer ${
                                isCurrent
                                  ? 'text-primary font-medium'
                                  : 'text-base-content/50 hover:text-base-content'
                              }`}
                            >
                              {h.text}
                            </button>
                          );
                        })}
                      </nav>
                    </aside>
                  )}
                </div>
              )
            )}
          </div>

          {/* Mobile Bottom DaisyUI v5 Dock (Thumb-Friendly Dual-Platform Touch) */}
          {viewMode !== 'focus' && (
            <div className="no-print dock dock-sm safe-dock md:hidden glass-surface bg-base-100 border-t border-base-content/10 z-20">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className={mobileDrawerOpen ? 'dock-active text-primary' : ''}
              >
                <FolderOpen className="w-4 h-4" />
                <span className="dock-label text-[10px]">文档</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('read')}
                className={viewMode === 'read' ? 'dock-active text-primary' : ''}
              >
                <BookOpen className="w-4 h-4" />
                <span className="dock-label text-[10px]">阅读</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={viewMode === 'split' ? 'dock-active text-primary' : ''}
              >
                <Columns2 className="w-4 h-4" />
                <span className="dock-label text-[10px]">编辑</span>
              </button>
              <button
                type="button"
                onClick={() => setAppearanceOpen(true)}
              >
                <Palette className="w-4 h-4" />
                <span className="dock-label text-[10px]">外观</span>
              </button>
              <button
                type="button"
                onClick={() => setSyncOpen(true)}
              >
                <Github className="w-4 h-4" />
                <span className="dock-label text-[10px]">同步</span>
              </button>
            </div>
          )}
        </div>

        {/* Left Drawer Side */}
        <div className="drawer-side z-30 no-print transition-all duration-300">
          <label
            htmlFor="md-drawer"
            aria-label="关闭侧栏"
            className="drawer-overlay"
          />
          <div className="h-full desktop-sidebar-shell">
            <Sidebar
              docs={docs}
              activeId={activeDoc?.id || ''}
              mountedFolderName={mountedFolderName}
              onSelect={(id) => {
                setActiveId(id);
                setMobileDrawerOpen(false);
              }}
              onCreateNew={handleCreateNew}
              onDelete={handleDeleteDoc}
              onOpenFile={handleOpenFileClick}
              onMountFolder={handleMountFolder}
              onOpenSearch={() => {
                setMobileDrawerOpen(false);
                setSearchOpen(true);
              }}
              onOpenSync={() => {
                setMobileDrawerOpen(false);
                setSyncOpen(true);
              }}
              canInstallPwa={Boolean(installPrompt)}
              onInstallPwa={handleInstallPwa}
              showIosInstallHint={showIosInstallHint}
              onOpenIosInstall={() => {
                setMobileDrawerOpen(false);
                setIosInstallOpen(true);
              }}
            />
          </div>
        </div>
      </div>

      {/* Modals */}
      <AppearanceModal
        open={appearanceOpen}
        settings={settings}
        onClose={() => setAppearanceOpen(false)}
        onUpdate={(patch) => withViewTransition(() => setSettings((s) => ({ ...s, ...patch })))}
        onExportMd={handleExportMd}
        onPrintPdf={() => window.print()}
      />

      <SearchModal
        open={searchOpen}
        docs={docs}
        onClose={() => setSearchOpen(false)}
        onSelect={(id) => setActiveId(id)}
      />

      <SyncModal
        open={syncOpen}
        config={ghConfig}
        busy={syncBusy}
        onClose={() => setSyncOpen(false)}
        onChangeConfig={(cfg) => {
          setGhConfig(cfg);
          saveGitHubConfig(cfg);
        }}
        onPull={handlePullGitHub}
        onPushCurrent={handlePushGitHub}
      />

      <MobileTocModal
        open={tocOpen}
        headings={parsed.headings}
        activeHeading={activeHeading}
        onClose={() => setTocOpen(false)}
        onSelect={scrollToHeading}
      />

      <IosInstallModal
        open={iosInstallOpen}
        onClose={() => setIosInstallOpen(false)}
      />

      {/* Restrained DaisyUI Toast */}
      {toast && (
        <div className="no-print toast toast-top toast-center z-50 pt-16 pointer-events-none">
          <div className="anim-toast alert py-2 px-4 rounded-full bg-neutral text-neutral-content text-xs shadow-lg border border-white/10 gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
