import React, { useMemo, useState } from 'react';
import {
  FilePlus2,
  FileText,
  FolderOpen,
  Github,
  Search,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { supportsLocalFolderMount } from '../lib/local-folder';
import type { DocSource, MarkdownDoc } from '../types';

interface SidebarProps {
  docs: MarkdownDoc[];
  activeId: string;
  mountedFolderName: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onDelete: (id: string) => void;
  onOpenFile: () => void;
  onMountFolder: () => void;
  onOpenSearch: () => void;
  onOpenSync: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  showIosInstallHint?: boolean;
  onOpenIosInstall?: () => void;
}

function formatShortTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return '刚刚';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  docs,
  activeId,
  mountedFolderName,
  onSelect,
  onCreateNew,
  onDelete,
  onOpenFile,
  onMountFolder,
  onOpenSearch,
  onOpenSync,
  canInstallPwa,
  onInstallPwa,
  showIosInstallHint,
  onOpenIosInstall,
}) => {
  const canMountFolder = supportsLocalFolderMount();
  const [sourceFilter, setSourceFilter] = useState<'all' | DocSource>('all');

  const availableSources = useMemo(() => {
    const set = new Set<DocSource>(docs.map((d) => d.source));
    return set;
  }, [docs]);

  const filteredDocs = useMemo(() => {
    if (sourceFilter === 'all') return docs;
    return docs.filter((d) => d.source === sourceFilter);
  }, [docs, sourceFilter]);

  return (
    <aside className="glass-surface safe-sidebar flex flex-col h-full w-72 bg-base-100/94 border-r border-base-content/8 text-base-content">
      {/* Brand Lockup with DaisyUI v5 Status & Version Badge */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3.5">
        <div className="flex items-center gap-2 select-none">
          <span className="status status-accent shadow-[0_0_10px_rgba(16,221,196,0.75)]" />
          <span className="text-[15px] font-bold tracking-tight">sjskks</span>
          <span className="badge badge-xs badge-soft badge-primary font-mono">2.0</span>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          title="新建文档"
          className="btn btn-ghost btn-xs btn-square text-base-content/70 hover:text-primary"
        >
          <FilePlus2 className="w-4 h-4" />
        </button>
      </div>

      {/* Minimal Search Trigger */}
      <div className="px-4 pb-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-base-content/55 bg-base-200/80 hover:bg-base-200 border border-base-content/8 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            搜索文档…
          </span>
          <kbd className="kbd kbd-xs bg-base-100 border-base-content/10 text-[10px]">Ctrl K</kbd>
        </button>
      </div>

      {/* Quick Source Actions */}
      <div className="px-4 pb-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenFile}
          className="btn btn-xs btn-soft flex-1 justify-start gap-1.5 font-normal rounded-lg"
        >
          <Upload className="w-3.5 h-3.5" />
          打开 .md
        </button>
        {canMountFolder && (
          <button
            type="button"
            onClick={onMountFolder}
            title="挂载电脑本地文件夹"
            className="btn btn-xs btn-soft flex-1 justify-start gap-1.5 font-normal rounded-lg"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            {mountedFolderName ? '换目录' : '挂文件夹'}
          </button>
        )}
      </div>

      {mountedFolderName && (
        <div className="mx-4 mb-2 px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary text-[11px] flex items-center gap-1.5 truncate">
          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">已挂载：{mountedFolderName}</span>
        </div>
      )}

      {/* Optional DaisyUI Source Filter Pills (only shown when >1 source exists) */}
      {availableSources.size > 1 && (
        <div className="px-4 pb-2 flex items-center gap-1 overflow-x-auto">
          {(
            [
              ['all', '全部'],
              ['local', '本地'],
              ['folder', '文件夹'],
              ['github', 'GitHub'],
            ] as const
          )
            .filter(([key]) => key === 'all' || availableSources.has(key))
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSourceFilter(key)}
                className={`btn btn-xs rounded-full px-2.5 h-6 min-h-0 text-[11px] font-normal ${
                  sourceFilter === key ? 'btn-primary' : 'btn-ghost text-base-content/55'
                }`}
              >
                {label}
              </button>
            ))}
        </div>
      )}

      {/* Clean DaisyUI Menu Document List */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
        <div className="px-2.5 py-1.5 flex items-center justify-between text-[10.5px] font-medium uppercase tracking-widest text-base-content/40">
          <span>文档</span>
          <span className="badge badge-xs badge-ghost font-mono text-[10px]">
            {filteredDocs.length}
          </span>
        </div>
        {filteredDocs.map((doc) => {
          const isActive = doc.id === activeId;
          const Icon =
            doc.source === 'folder' ? FolderOpen : doc.source === 'github' ? Github : FileText;
          return (
            <div
              key={doc.id}
              onClick={() => onSelect(doc.id)}
              className={`doc-item group flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer ${
                isActive
                  ? 'bg-primary/12 text-primary font-medium'
                  : 'text-base-content/75 hover:bg-base-200/75 hover:text-base-content'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-primary' : 'text-base-content/40'
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] truncate leading-snug">{doc.title}</div>
                {doc.path.includes('/') && (
                  <div className="text-[10.5px] text-base-content/40 truncate font-mono">
                    {doc.path}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {doc.dirty && <span className="status status-accent status-xs" />}
                <span className="text-[10.5px] font-mono text-base-content/35 group-hover:hidden">
                  {formatShortTime(doc.updatedAt)}
                </span>
                {docs.length > 1 && (
                  <button
                    type="button"
                    title="移除文档"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(doc.id);
                    }}
                    className="hidden group-hover:inline-flex btn btn-ghost btn-xs btn-square text-base-content/45 hover:text-error"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Minimal Footer Sync & App Install Triggers (Android/Desktop PWA + iOS Safari Guide) */}
      <div className="p-3 border-t border-base-content/8 space-y-1.5">
        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="btn btn-sm btn-primary btn-soft w-full justify-between rounded-xl font-medium text-xs"
          >
            <span className="inline-flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5" />
              安装为独立应用
            </span>
            <span className="badge badge-xs badge-primary font-mono">APP</span>
          </button>
        )}
        {!canInstallPwa && showIosInstallHint && onOpenIosInstall && (
          <button
            type="button"
            onClick={onOpenIosInstall}
            className="btn btn-sm btn-primary btn-soft w-full justify-between rounded-xl font-medium text-xs"
          >
            <span className="inline-flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5" />
              添加到 iPhone 主屏幕
            </span>
            <span className="badge badge-xs badge-primary font-mono">iOS</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSync}
          className="btn btn-sm btn-ghost w-full justify-between rounded-xl font-normal text-xs text-base-content/70 hover:text-base-content hover:bg-base-200/80"
        >
          <span className="inline-flex items-center gap-2">
            <Github className="w-3.5 h-3.5" />
            GitHub 多端免费同步
          </span>
          <span className="badge badge-xs badge-ghost font-mono opacity-70">SYNC</span>
        </button>
      </div>
    </aside>
  );
};
