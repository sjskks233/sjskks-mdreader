import React, { useRef } from 'react';
import { Bold, Code2, Heading2, Italic, Quote, Sigma, Table } from 'lucide-react';
import type { MarkdownDoc } from '../types';

interface EditorPaneProps {
  doc: MarkdownDoc;
  onChangeTitle: (title: string) => void;
  onChangeContent: (content: string) => void;
  onSave: () => void;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  doc,
  onChangeTitle,
  onChangeContent,
  onSave,
}) => {
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  const wrapSelection = (before: string, after = '', fallback = '文本') => {
    const ta = taRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = doc.content.slice(start, end) || fallback;
    const next =
      doc.content.slice(0, start) + before + selected + after + doc.content.slice(end);
    onChangeContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onSave();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**', '**', '加粗内容');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*', '*', '斜体内容');
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      wrapSelection('  ', '', '');
    }
  };

  const tools = [
    { icon: Heading2, title: '二级标题', action: () => wrapSelection('\n## ', '\n', '小节标题') },
    { icon: Bold, title: '加粗 (Ctrl+B)', action: () => wrapSelection('**', '**', '加粗文本') },
    { icon: Italic, title: '斜体 (Ctrl+I)', action: () => wrapSelection('*', '*', '斜体文本') },
    { icon: Quote, title: '引用块', action: () => wrapSelection('\n> ', '\n', '引用内容') },
    { icon: Code2, title: '代码块', action: () => wrapSelection('\n```ts\n', '\n```\n', '// code') },
    { icon: Sigma, title: '数学公式', action: () => wrapSelection('\n$$\n', '\n$$\n', 'E = mc^2') },
    {
      icon: Table,
      title: '插入表格',
      action: () =>
        wrapSelection(
          '\n| 列一 | 列二 |\n| :--- | :--- |\n| 内容 | 内容 |\n',
          '',
          ''
        ),
    },
  ];

  return (
    <div className="glass-sheet flex flex-col h-full rounded-2xl bg-base-100 border border-base-content/8 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Minimal Formatting Strip */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-base-content/8 bg-base-200/45">
        <input
          type="text"
          value={doc.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="文档标题…"
          className="bg-transparent text-sm font-semibold text-base-content outline-none flex-1 min-w-0 placeholder:text-base-content/35"
        />
        <div className="flex items-center gap-0.5 shrink-0">
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.title}
                type="button"
                title={t.title}
                onClick={t.action}
                className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-base-content"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Pure Distraction-Free Monospace Markdown Area */}
      <textarea
        ref={taRef}
        value={doc.content}
        onChange={(e) => onChangeContent(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        placeholder="开始书写 Markdown…"
        className="flex-1 w-full resize-none bg-transparent p-5 sm:p-6 font-mono text-[14px] leading-7 text-base-content/90 outline-none placeholder:text-base-content/30"
      />
    </div>
  );
};
