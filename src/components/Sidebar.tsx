import React from 'react';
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
import type { MarkdownDoc } from '../types';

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
}) => {
  const canMountFolder = supportsLocalFolderMount();

  return (
    <aside className="glass-surface flex flex-col h-full w-72 bg-base-100/92 border-r border-base-content/8 text-base-content">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div className="flex items-center gap-2.5 select-none">
          <span className="w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_12px_rgba(16,221,196,0.75)]" />
          <span className="text-[15px] font-bold tracking-tight">sjskks</span>
          <span className="text-[11px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded-md bg-base-content/6 text-base-content/60">
            mdreader
          </span>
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
          className="btn btn-xs btn-ghost flex-1 justify-start gap-1.5 font-normal text-base-content/70 hover:bg-base-200/80 rounded-lg"
        >
          <Upload className="w-3.5 h-3.5" />
          打开 .md
        </button>
        {canMountFolder && (
          <button
            type="button"
            onClick={onMountFolder}
            title="挂载电脑本地文件夹"
            className="btn btn-xs btn-ghost flex-1 justify-start gap-1.5 font-normal text-base-content/70 hover:bg-base-200/80 rounded-lg"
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

      {/* Clean Document List */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
        <div className="px-2.5 py-1.5 text-[10.5px] font-medium uppercase tracking-widest text-base-content/40">
          文档 · {docs.length}
        </div>
        {docs.map((doc) => {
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
                {doc.dirty && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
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

      {/* Minimal Footer Sync & Optional PWA Install Trigger */}
      <div className="p-3 border-t border-base-content/8 space-y-1">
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
            <span className="text-[10px] font-mono opacity-75">APP</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSync}
          className="btn btn-sm btn-ghost w-full justify-between rounded-xl font-normal text-xs text-base-content/65 hover:text-base-content hover:bg-base-200/80"
        >
          <span className="inline-flex items-center gap-2">
            <Github className="w-3.5 h-3.5" />
            GitHub 双端免费同步
          </span>
          <span className="text-[10px] font-mono opacity-55">SYNC</span>
        </button>
      </div>
    </aside>
  );
};
