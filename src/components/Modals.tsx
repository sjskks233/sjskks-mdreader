import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Download,
  FileText,
  Github,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  THEMES,
  type FontFamily,
  type GitHubSyncConfig,
  type MarkdownDoc,
  type ReaderSettings,
  type WidthPreset,
} from '../types';

/* ---------- 1. Appearance & Export Modal ---------- */
interface AppearanceModalProps {
  open: boolean;
  settings: ReaderSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onExportMd: () => void;
  onPrintPdf: () => void;
}

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  settings,
  onClose,
  onUpdate,
  onExportMd,
  onPrintPdf,
}) => {
  if (!open) return null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="anim-modal w-full max-w-md rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold tracking-tight">阅读外观与导出</h3>
            <p className="text-xs text-base-content/50 mt-0.5">
              SiliconScale 玻璃态 × DaisyUI v5 精选阅读主题
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6 Curated Themes */}
        <div className="space-y-2.5">
          <div className="text-xs font-medium text-base-content/60">主题氛围</div>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdate({ theme: t.id })}
                  className={`theme-card flex items-center justify-between px-3 py-2.5 rounded-xl border text-left cursor-pointer ${
                    active
                      ? 'border-primary bg-primary/8 ring-1 ring-primary/30'
                      : 'border-base-content/10 hover:border-base-content/25 bg-base-200/40'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      {t.name}
                      {active && <Check className="w-3 h-3 text-primary" />}
                    </div>
                    <div className="text-[10.5px] text-base-content/50">{t.desc}</div>
                  </div>
                  <div className="flex -space-x-1">
                    {t.swatches.map((hex, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: hex }}
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Typography Controls */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-base-content/60">正文字体</span>
            <div className="join">
              {(
                [
                  ['sans', '无衬线'],
                  ['serif', '书刊衬线'],
                  ['mono', '等宽'],
                ] as [FontFamily, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdate({ fontFamily: val })}
                  className={`btn btn-xs join-item ${
                    settings.fontFamily === val ? 'btn-primary' : 'btn-ghost border-base-content/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-base-content/60">版心宽度</span>
            <div className="join">
              {(
                [
                  ['narrow', '舒适'],
                  ['medium', '标准'],
                  ['wide', '宽幅'],
                ] as [WidthPreset, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdate({ width: val })}
                  className={`btn btn-xs join-item ${
                    settings.width === val ? 'btn-primary' : 'btn-ghost border-base-content/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-base-content/60">正文字号</span>
              <span className="font-mono text-primary">{settings.fontSize}px</span>
            </div>
            <input
              type="range"
              min={14}
              max={21}
              step={1}
              value={settings.fontSize}
              onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
              className="range range-xs range-primary w-full"
            />
          </div>
        </div>

        {/* Export Actions */}
        <div className="pt-3 border-t border-base-content/8 flex items-center gap-2">
          <button
            type="button"
            onClick={onExportMd}
            className="btn btn-sm btn-ghost border border-base-content/12 flex-1 gap-1.5 rounded-xl"
          >
            <Download className="w-3.5 h-3.5" />
            导出 .md
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(onPrintPdf, 180);
            }}
            className="btn btn-sm btn-primary flex-1 gap-1.5 rounded-xl"
          >
            <Printer className="w-3.5 h-3.5" />
            导出 PDF
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 2. Quick Search Modal (Ctrl + K) ---------- */
interface SearchModalProps {
  open: boolean;
  docs: MarkdownDoc[];
  onClose: () => void;
  onSelect: (id: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, docs, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.path.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
    );
  }, [docs, query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[idx]) {
      e.preventDefault();
      onSelect(results[idx].id);
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/35 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="anim-modal w-full max-w-lg rounded-2xl bg-base-100 border border-base-content/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-base-content/8">
          <Search className="w-4 h-4 text-base-content/45" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            placeholder="搜索文档标题或正文关键词…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-base-content/40"
          />
          <kbd className="kbd kbd-xs">Esc</kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/45">没有匹配的文档</div>
          ) : (
            results.map((doc, i) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  onSelect(doc.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  i === idx ? 'bg-primary/12 text-primary' : 'hover:bg-base-200/70'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0 opacity-60" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{doc.title}</div>
                  <div className="text-xs opacity-50 truncate">
                    {doc.content.replace(/[#>*`\n]+/g, ' ').slice(0, 72)}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- 3. Free GitHub Private Repo Sync Modal ---------- */
interface SyncModalProps {
  open: boolean;
  config: GitHubSyncConfig;
  busy: boolean;
  onClose: () => void;
  onChangeConfig: (cfg: GitHubSyncConfig) => void;
  onPull: () => void;
  onPushCurrent: () => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  open,
  config,
  busy,
  onClose,
  onChangeConfig,
  onPull,
  onPushCurrent,
}) => {
  if (!open) return null;

  const setField = (k: keyof GitHubSyncConfig, v: string) =>
    onChangeConfig({ ...config, [k]: v });

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="anim-modal w-full max-w-md rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Github className="w-4 h-4 text-primary" />
            <div>
              <h3 className="text-sm font-semibold">GitHub 免费双端同步</h3>
              <p className="text-[11px] text-base-content/50">
                直连你的私有仓库，Token 仅存在本机浏览器
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="form-control">
              <span className="text-[11px] text-base-content/60 mb-1 block">用户名 (Owner)</span>
              <input
                type="text"
                value={config.owner}
                onChange={(e) => setField('owner', e.target.value)}
                placeholder="例如 sjskks"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </label>
            <label className="form-control">
              <span className="text-[11px] text-base-content/60 mb-1 block">仓库名 (Repo)</span>
              <input
                type="text"
                value={config.repo}
                onChange={(e) => setField('repo', e.target.value)}
                placeholder="例如 my-notes"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="form-control">
              <span className="text-[11px] text-base-content/60 mb-1 block">分支 (Branch)</span>
              <input
                type="text"
                value={config.branch}
                onChange={(e) => setField('branch', e.target.value)}
                placeholder="main"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </label>
            <label className="form-control">
              <span className="text-[11px] text-base-content/60 mb-1 block">子目录（可选）</span>
              <input
                type="text"
                value={config.dir}
                onChange={(e) => setField('dir', e.target.value)}
                placeholder="例如 notes"
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </label>
          </div>

          <label className="form-control block">
            <span className="text-[11px] text-base-content/60 mb-1 block">
              Personal Access Token（私有仓库或推送必填）
            </span>
            <input
              type="password"
              value={config.token}
              onChange={(e) => setField('token', e.target.value)}
              placeholder="github_pat_..."
              className="input input-sm input-bordered w-full rounded-xl font-mono"
            />
          </label>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onPull}
            className="btn btn-sm btn-ghost border border-base-content/15 flex-1 gap-1.5 rounded-xl"
          >
            <CloudDownload className="w-4 h-4" />
            {busy ? '同步中…' : '拉取仓库 .md'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onPushCurrent}
            className="btn btn-sm btn-primary flex-1 gap-1.5 rounded-xl"
          >
            <CloudUpload className="w-4 h-4" />
            {busy ? '推送中…' : '推送当前文档'}
          </button>
        </div>
      </div>
    </div>
  );
};
