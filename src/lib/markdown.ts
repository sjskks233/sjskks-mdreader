import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import katex from 'katex';
import type { TocHeading } from '../types';

export interface ParsedMarkdown {
  html: string;
  headings: TocHeading[];
  wordCount: number;
  readMinutes: number;
  hasMermaid: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(text: string, seen: Map<string, number>): string {
  const base = text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-') || 'section';
  const count = seen.get(base) || 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

// Protect fenced code blocks & inline code spans while rendering KaTeX math expressions
function renderMathTokens(src: string): string {
  const placeholders: string[] = [];
  const stash = (raw: string) => {
    const key = `@@CODE_STASH_${placeholders.length}@@`;
    placeholders.push(raw);
    return key;
  };

  // Stash fenced code blocks and inline code spans
  let text = src.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, stash);
  text = text.replace(/`[^`\n]+`/g, stash);

  // Display math $$...$$
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    try {
      const rendered = katex.renderToString(expr.trim(), {
        displayMode: true,
        throwOnError: false,
      });
      return `\n<div class="my-4">${rendered}</div>\n`;
    } catch {
      return _m;
    }
  });

  // Inline math $...$ (avoid matching currency like $100 or empty $$)
  text = text.replace(/(?<!\\)\$(?!\s)([^\n$]+?)(?<!\s)\$/g, (_m, expr: string) => {
    if (/^\d[\d,.]*$/.test(expr.trim())) return _m;
    try {
      return katex.renderToString(expr.trim(), {
        displayMode: false,
        throwOnError: false,
      });
    } catch {
      return _m;
    }
  });

  // Restore stashed code segments
  return text.replace(/@@CODE_STASH_(\d+)@@/g, (_m, idx: string) => placeholders[Number(idx)] ?? '');
}

export function computeDocStats(markdown: string): { wordCount: number; readMinutes: number } {
  const clean = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`_\-\[\]()]/g, ' ');
  const cjk = (clean.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const latin = (clean.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  const wordCount = cjk + latin;
  const readMinutes = Math.max(1, Math.ceil(cjk / 380 + latin / 220));
  return { wordCount, readMinutes };
}

export function parseMarkdown(markdown: string): ParsedMarkdown {
  const headings: TocHeading[] = [];
  const slugSeen = new Map<string, number>();
  let hasMermaid = false;
  let checkboxIdx = 0;

  const marked = new Marked({ gfm: true, breaks: false });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        const plainText = inner.replace(/<[^>]+>/g, '').trim();
        const id = slugify(plainText, slugSeen);
        if (depth >= 1 && depth <= 3) {
          headings.push({ id, text: plainText, level: depth });
        }
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const language = (lang || '').trim().toLowerCase();
        if (language === 'mermaid') {
          hasMermaid = true;
          const encoded = encodeURIComponent(text);
          return `<div class="md-mermaid-box" data-mermaid="${encoded}"><span class="text-xs opacity-50">正在渲染流程图…</span></div>\n`;
        }
        let highlighted = escapeHtml(text);
        if (language && hljs.getLanguage(language)) {
          highlighted = hljs.highlight(text, { language }).value;
        } else if (text.trim().length > 0) {
          try {
            highlighted = hljs.highlightAuto(text).value;
          } catch {
            highlighted = escapeHtml(text);
          }
        }
        const label = language || 'text';
        const copyPayload = encodeURIComponent(text);
        return `
<div class="md-code-wrap">
  <div class="md-code-head">
    <span>${escapeHtml(label)}</span>
    <button type="button" class="md-copy-btn" data-copy-code="${copyPayload}">复制</button>
  </div>
  <pre><code class="hljs language-${escapeHtml(label)}">${highlighted}</code></pre>
</div>\n`;
      },
      checkbox({ checked }) {
        const idx = checkboxIdx++;
        return `<input type="checkbox" data-task-index="${idx}" ${checked ? 'checked' : ''} />`;
      },
    },
  });

  const withMath = renderMathTokens(markdown);
  const rawHtml = marked.parse(withMath) as string;
  const html = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'mfrac', 'msqrt', 'mspace', 'annotation', 'mstyle', 'mtable', 'mtr', 'mtd', 'mover', 'munder'],
    ADD_ATTR: ['data-copy-code', 'data-mermaid', 'data-task-index', 'target', 'rel', 'aria-hidden', 'encoding'],
  });

  const stats = computeDocStats(markdown);
  return {
    html,
    headings,
    wordCount: stats.wordCount,
    readMinutes: stats.readMinutes,
    hasMermaid,
  };
}

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;

export async function renderMermaidInElement(container: HTMLElement, isDark: boolean): Promise<void> {
  const blocks = Array.from(container.querySelectorAll<HTMLElement>('.md-mermaid-box[data-mermaid]'));
  if (blocks.length === 0) return;

  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => m.default);
  }
  const mermaid = await mermaidPromise;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: isDark ? 'dark' : 'neutral',
    fontFamily: 'Inter, PingFang SC, sans-serif',
    flowchart: { padding: 18, htmlLabels: true },
  });

  for (let i = 0; i < blocks.length; i++) {
    const el = blocks[i];
    const encoded = el.getAttribute('data-mermaid');
    if (!encoded) continue;
    const code = decodeURIComponent(encoded);
    try {
      const id = `mmd-${Date.now()}-${i}`;
      const { svg } = await mermaid.render(id, code);
      el.innerHTML = svg;
    } catch {
      el.innerHTML = `<pre class="text-xs opacity-70 p-2">${escapeHtml(code)}</pre>`;
    }
  }
}
