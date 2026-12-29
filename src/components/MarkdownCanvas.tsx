import React, { useEffect, useRef } from 'react';
import { Clock, FileText, FolderOpen, Github, Hash } from 'lucide-react';
import { renderMermaidInElement, type ParsedMarkdown } from '../lib/markdown';
import type { MarkdownDoc, ReaderSettings } from '../types';

interface MarkdownCanvasProps {
  doc: MarkdownDoc;
  parsed: ParsedMarkdown;
  settings: ReaderSettings;
  isDarkTheme: boolean;
  onToggleTask: (taskIndex: number) => void;
  onToast: (msg: string) => void;
}

const WIDTH_CLASS: Record<ReaderSettings['width'], string> = {
  narrow: 'max-w-[660px]',
  medium: 'max-w-[780px]',
  wide: 'max-w-[940px]',
};

const FONT_CLASS: Record<ReaderSettings['fontFamily'], string> = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
};

export const MarkdownCanvas: React.FC<MarkdownCanvasProps> = React.memo(({
  doc,
  parsed,
  settings,
  isDarkTheme,
  onToggleTask,
  onToast,
}) => {
  const articleRef = useRef<HTMLElement | null>(null);

  // Lazy-render Mermaid diagrams whenever HTML or theme light/dark changes
  useEffect(() => {
    const el = articleRef.current;
    if (!el || !parsed.hasMermaid) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled && articleRef.current) {
        renderMermaidInElement(articleRef.current, isDarkTheme).catch(() => {});
      }
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsed.html, parsed.hasMermaid, isDarkTheme]);

  // Event delegation for code-copy buttons & interactive task checkboxes
  const handleArticleClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;

    const copyBtn = target.closest<HTMLButtonElement>('[data-copy-code]');
    if (copyBtn) {
      const payload = copyBtn.getAttribute('data-copy-code');
      if (payload) {
        navigator.clipboard
          ?.writeText(decodeURIComponent(payload))
          .then(() => {
            copyBtn.textContent = '已复制 ✓';
            copyBtn.classList.add('copied');
            onToast('代码已复制到剪贴板');
            setTimeout(() => {
              copyBtn.textContent = '复制';
              copyBtn.classList.remove('copied');
            }, 1500);
          })
          .catch(() => onToast('复制失败，请手动复制'));
      }
      return;
    }

    if (target instanceof HTMLInputElement && target.type === 'checkbox') {
      const idxAttr = target.getAttribute('data-task-index');
      if (idxAttr !== null) {
        onToggleTask(Number(idxAttr));
      }
    }
  };

  const sourceBadge =
    doc.source === 'folder'
      ? { icon: FolderOpen, label: '本地文件夹' }
      : doc.source === 'github'
        ? { icon: Github, label: 'GitHub 同步' }
        : { icon: FileText, label: '本地工作区' };
  const SourceIcon = sourceBadge.icon;

  return (
    <div
      key={doc.id}
      className={`anim-doc-enter mx-auto w-full ${WIDTH_CLASS[settings.width]} transition-[max-width] duration-300`}
    >
      <div className="glass-sheet card rounded-2xl px-5 py-7 sm:px-12 sm:py-12 bg-base-100 border border-base-content/8 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_16px_40px_-28px_rgba(0,0,0,0.16)] transition-shadow duration-300">
        {/* DaisyUI v5 Editorial Metadata Strip */}
        <div className="no-print mb-7 flex flex-wrap items-center gap-2 text-xs text-base-content/55 border-b border-base-content/8 pb-4">
          <span className="badge badge-soft badge-primary badge-sm gap-1.5 font-medium">
            <SourceIcon className="w-3 h-3" />
            {sourceBadge.label}
          </span>
          <span className="badge badge-ghost badge-sm font-mono text-[11px] text-base-content/60">
            {parsed.wordCount.toLocaleString()} 字
          </span>
          <span className="badge badge-ghost badge-sm gap-1 text-[11px] text-base-content/60">
            <Clock className="w-3 h-3" />约 {parsed.readMinutes} 分钟
          </span>
          {parsed.headings.length > 0 && (
            <span className="hidden sm:inline-flex badge badge-ghost badge-sm gap-1 text-[11px] text-base-content/55">
              <Hash className="w-3 h-3" />
              {parsed.headings.length} 节
            </span>
          )}
          {doc.dirty && (
            <span className="badge badge-soft badge-accent badge-sm gap-1.5 font-medium ml-auto">
              <span className="status status-accent status-xs" />
              未保存
            </span>
          )}
        </div>

        {/* Rendered Prose Article */}
        <article
          ref={articleRef}
          onClick={handleArticleClick}
          style={{ fontSize: `${settings.fontSize}px` }}
          className={`prose max-w-none md-article ${FONT_CLASS[settings.fontFamily]}`}
          dangerouslySetInnerHTML={{ __html: parsed.html }}
        />
      </div>
    </div>
  );
});
