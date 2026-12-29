import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Download,
  FileText,
  FolderOpen,
  Github,
  ListTree,
  PlusSquare,
  Printer,
  Search,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import {
  THEMES,
  type FontFamily,
  type GitHubSyncConfig,
  type MarkdownDoc,
  type ReaderSettings,
  type TocHeading,
  type WidthPreset,
} from '../types';

/* ---------- 1. DaisyUI v5 Flagship Appearance & Live Theme Gallery Modal ---------- */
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
      className="anim-backdrop fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="anim-sheet sm:anim-modal safe-sheet w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight">阅读外观与主题</h3>
              <span className="badge badge-xs badge-soft badge-primary font-mono">DaisyUI v5</span>
            </div>
            <p className="text-xs text-base-content/50 mt-0.5">
              实时色卡预览 · 8 款精选护眼书刊与暗色主题
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* DaisyUI Signature Live Theme Preview Grid */}
        <fieldset className="fieldset p-0">
          <legend className="fieldset-legend text-xs font-medium text-base-content/60 pt-0 pb-2">
            主题氛围
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {THEMES.map((t) => {
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-theme={t.id}
                  onClick={() => onUpdate({ theme: t.id })}
                  className={`theme-card group relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left cursor-pointer bg-base-100 text-base-content ${
                    active
                      ? 'border-primary ring-2 ring-primary/35 shadow-sm'
                      : 'border-base-content/12 hover:border-base-content/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold flex items-center gap-1.5 truncate">
                      <span>{t.name}</span>
                      {active && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                    </div>
                    <div className="text-[10.5px] opacity-60 truncate mt-0.5">{t.desc}</div>
                  </div>
                  {/* Authentic DaisyUI Mini Palette Chip */}
                  <div className="shrink-0 grid grid-cols-2 gap-1 p-1.5 rounded-lg bg-base-200 border border-base-content/10">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                    <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral" />
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Typography Controls */}
        <div className="space-y-4 rounded-2xl bg-base-200/55 border border-base-content/6 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-base-content/65">正文字体</span>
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
                    settings.fontFamily === val
                      ? 'btn-primary'
                      : 'btn-ghost bg-base-100/70 border-base-content/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-base-content/65">版心宽度</span>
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
                    settings.width === val
                      ? 'btn-primary'
                      : 'btn-ghost bg-base-100/70 border-base-content/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-base-content/65">正文字号</span>
              <span className="badge badge-xs badge-soft badge-primary font-mono">
                {settings.fontSize}px
              </span>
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
            <div className="flex justify-between px-0.5 text-[10px] font-mono text-base-content/40">
              <span>14</span>
              <span>16</span>
              <span>18</span>
              <span>21</span>
            </div>
          </div>
        </div>

        {/* Export Actions */}
        <div className="pt-1 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportMd}
            className="btn btn-sm btn-soft flex-1 gap-1.5 rounded-xl"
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

/* ---------- 2. Quick Search Command Palette (Ctrl + K) ---------- */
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
      className="anim-backdrop fixed inset-0 z-[70] flex items-start justify-center pt-[10vh] sm:pt-[14vh] bg-black/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="anim-modal w-full max-w-lg rounded-2xl bg-base-100 border border-base-content/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-base-content/8">
          <Search className="w-4 h-4 text-primary/80 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            placeholder="搜索文档标题或正文关键词…"
            className="flex-1 bg-transparent text-base sm:text-sm outline-none placeholder:text-base-content/40"
          />
          <kbd className="kbd kbd-xs hidden sm:inline-flex">Esc</kbd>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle sm:hidden">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/45">没有匹配的文档</div>
          ) : (
            results.map((doc, i) => {
              const Icon =
                doc.source === 'folder' ? FolderOpen : doc.source === 'github' ? Github : FileText;
              const badgeText =
                doc.source === 'folder' ? '文件夹' : doc.source === 'github' ? 'GitHub' : '本地';
              return (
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
                  <Icon className="w-4 h-4 shrink-0 opacity-65" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{doc.title}</span>
                      <span className="badge badge-xs badge-ghost opacity-70 shrink-0">
                        {badgeText}
                      </span>
                    </div>
                    <div className="text-xs opacity-50 truncate mt-0.5">
                      {doc.content.replace(/[#>*`\n]+/g, ' ').slice(0, 72)}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-base-content/8 bg-base-200/40 text-[11px] text-base-content/45">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd kbd-xs">↑</kbd>
              <kbd className="kbd kbd-xs">↓</kbd> 选择
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd kbd-xs">↵</kbd> 打开
            </span>
          </div>
          <span>共 {results.length} 份匹配</span>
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

  const isConfigured = Boolean(config.owner.trim() && config.repo.trim());

  return (
    <div
      className="anim-backdrop fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="anim-sheet sm:anim-modal safe-sheet w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/12 text-primary flex items-center justify-center">
              <Github className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">GitHub 免费多端同步</h3>
                {isConfigured && (
                  <span className="badge badge-xs badge-soft badge-success gap-1">
                    <span className="status status-success status-xs" />
                    已配置
                  </span>
                )}
              </div>
              <p className="text-[11px] text-base-content/50">
                直连你的私有仓库，Token 仅存本机
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <fieldset className="fieldset p-0">
              <legend className="fieldset-legend text-[11px] text-base-content/60 py-1">
                用户名 (Owner)
              </legend>
              <input
                type="text"
                value={config.owner}
                onChange={(e) => setField('owner', e.target.value)}
                placeholder="例如 sjskks233"
                className="input input-sm w-full rounded-xl text-base sm:text-xs"
              />
            </fieldset>
            <fieldset className="fieldset p-0">
              <legend className="fieldset-legend text-[11px] text-base-content/60 py-1">
                仓库名 (Repo)
              </legend>
              <input
                type="text"
                value={config.repo}
                onChange={(e) => setField('repo', e.target.value)}
                placeholder="例如 my-notes"
                className="input input-sm w-full rounded-xl text-base sm:text-xs"
              />
            </fieldset>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <fieldset className="fieldset p-0">
              <legend className="fieldset-legend text-[11px] text-base-content/60 py-1">
                分支 (Branch)
              </legend>
              <input
                type="text"
                value={config.branch}
                onChange={(e) => setField('branch', e.target.value)}
                placeholder="main"
                className="input input-sm w-full rounded-xl text-base sm:text-xs"
              />
            </fieldset>
            <fieldset className="fieldset p-0">
              <legend className="fieldset-legend text-[11px] text-base-content/60 py-1">
                子目录（可选）
              </legend>
              <input
                type="text"
                value={config.dir}
                onChange={(e) => setField('dir', e.target.value)}
                placeholder="例如 notes"
                className="input input-sm w-full rounded-xl text-base sm:text-xs"
              />
            </fieldset>
          </div>

          <fieldset className="fieldset p-0">
            <legend className="fieldset-legend text-[11px] text-base-content/60 py-1">
              Personal Access Token（私有仓库或推送必填）
            </legend>
            <input
              type="password"
              value={config.token}
              onChange={(e) => setField('token', e.target.value)}
              placeholder="github_pat_..."
              className="input input-sm w-full rounded-xl font-mono text-base sm:text-xs"
            />
          </fieldset>
        </div>

        {/* Built-in Quick Guide Accordion (DaisyUI v5 Collapse) */}
        <div className="collapse collapse-arrow bg-base-200/60 border border-base-content/8 rounded-xl">
          <input type="checkbox" />
          <div className="collapse-title text-xs font-medium py-2.5 min-h-0 text-base-content/70">
            30 秒配置教程（免费同步电脑 / Android / iPhone）
          </div>
          <div className="collapse-content text-[11.5px] leading-relaxed text-base-content/65 space-y-1 pb-3">
            <p>1. 在 GitHub 建一个私有仓库（如 my-notes），勾选 README 初始化。</p>
            <p>2. 生成 Fine-grained Token：仅选该仓库，Contents 权限设为 Read and write。</p>
            <p>3. 电脑与手机填相同配置，点「推送」上传、点「拉取」同步即可。</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onPull}
            className="btn btn-sm btn-soft flex-1 gap-1.5 rounded-xl"
          >
            {busy ? <span className="loading loading-spinner loading-xs" /> : <CloudDownload className="w-4 h-4" />}
            {busy ? '同步中…' : '拉取仓库 .md'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onPushCurrent}
            className="btn btn-sm btn-primary flex-1 gap-1.5 rounded-xl"
          >
            {busy ? <span className="loading loading-spinner loading-xs" /> : <CloudUpload className="w-4 h-4" />}
            {busy ? '推送中…' : '推送当前文档'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. Mobile & Tablet TOC Bottom Sheet (DaisyUI v5) ---------- */
interface MobileTocModalProps {
  open: boolean;
  headings: TocHeading[];
  activeHeading: string;
  onClose: () => void;
  onSelect: (id: string) => void;
}

export const MobileTocModal: React.FC<MobileTocModalProps> = ({
  open,
  headings,
  activeHeading,
  onClose,
  onSelect,
}) => {
  if (!open) return null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="anim-sheet sm:anim-modal safe-sheet w-full sm:max-w-md max-h-[75dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-base-content/8">
          <div className="flex items-center gap-2">
            <ListTree className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold">目录大纲</h3>
            <span className="badge badge-xs badge-ghost font-mono">{headings.length}</span>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {headings.map((h) => {
            const isCurrent = h.id === activeHeading;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  onSelect(h.id);
                  onClose();
                }}
                style={{ paddingLeft: `${(h.level - 1) * 14 + 12}px` }}
                className={`w-full text-left py-2.5 pr-3 rounded-xl text-sm truncate transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-primary/12 text-primary font-medium'
                    : 'text-base-content/75 hover:bg-base-200/70'
                }`}
              >
                {h.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------- 5. iPhone Safari Standalone App Install Guide ---------- */
interface IosInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const IosInstallModal: React.FC<IosInstallModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="anim-sheet sm:anim-modal safe-sheet w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-base-100 border border-base-content/10 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/12 text-primary flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">安装到 iPhone 主屏幕</h3>
              <p className="text-[11px] text-base-content/50">全屏无地址栏 · 支持离线阅读 · 永不过期</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-xs btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="steps steps-vertical w-full text-xs">
          <li className="step step-primary">
            <div className="text-left py-1">
              <div className="font-medium flex items-center gap-1.5">
                轻点 Safari 底部工具栏的「分享」按钮
                <Share className="w-3.5 h-3.5 text-primary inline" />
              </div>
              <div className="text-base-content/50 text-[11px] mt-0.5">
                若在微信/QQ 内打开，请先点右上角选择「在 Safari 中打开」
              </div>
            </div>
          </li>
          <li className="step step-primary">
            <div className="text-left py-1">
              <div className="font-medium flex items-center gap-1.5">
                下滑选择「添加到主屏幕」
                <PlusSquare className="w-3.5 h-3.5 text-primary inline" />
              </div>
              <div className="text-base-content/50 text-[11px] mt-0.5">
                点击右上角「添加」即可像原生 App 一样从桌面启动
              </div>
            </div>
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="btn btn-sm btn-primary w-full rounded-xl"
        >
          知道了
        </button>
      </div>
    </div>
  );
};
