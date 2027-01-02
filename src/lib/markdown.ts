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

interface StashedMath {
  expr: string;
  display: boolean;
}

const CALLOUT_META: Record<string, { label: string; cls: string }> = {
  NOTE: { label: '说明', cls: 'md-callout-note' },
  TIP: { label: '提示', cls: 'md-callout-tip' },
  IMPORTANT: { label: '重点', cls: 'md-callout-important' },
  WARNING: { label: '注意', cls: 'md-callout-warning' },
  CAUTION: { label: '警示', cls: 'md-callout-caution' },
};

const KATEX_MACROS: Record<string, string> = {
  '\\dd': '\\mathrm{d}',
  '\\ee': '\\mathrm{e}',
  '\\ii': '\\mathrm{i}',
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\C': '\\mathbb{C}',
};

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

function readableMathPreview(expr: string): string {
  return expr
    .replace(/\\(?:vec|overrightarrow|hat|bar|tilde|mathbf|mathrm|text|textbf)\{([^}]*)\}/g, '$1')
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Stash all LaTeX math expressions BEFORE Markdown parsing using Markdown-inert
 * alphanumeric tokens (no _, *, |, or newlines). This guarantees KaTeX's multi-line
 * <svg><path d="..."/></svg> (used by \vec, \sqrt, \left(\right), etc.) and math
 * symbols like | or _ are NEVER mangled by GFM table or emphasis parsers.
 */
function protectMathBeforeMarkdown(src: string): {
  prepared: string;
  mathStash: StashedMath[];
} {
  const codeStash: string[] = [];
  const mathStash: StashedMath[] = [];

  const stashCode = (raw: string) => {
    const token = `XMDCODE${codeStash.length}X`;
    codeStash.push(raw);
    return token;
  };

  const stashMath = (expr: string, display: boolean) => {
    const token = `XMDMATH${mathStash.length}X`;
    mathStash.push({ expr: expr.trim(), display });
    return token;
  };

  // 1. Protect fenced code blocks and inline code spans (strictly linear-time, zero ReDoS)
  let text = src.replace(/(^|\n)[ \t]*(?:```[\s\S]*?```|~~~[\s\S]*?~~~)/g, stashCode);
  text = text.replace(/``[^`\n]+``|`[^`\n]+`/g, stashCode);

  // 2. Display math: $$ ... $$
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    if (!expr.trim()) return _m;
    return stashMath(expr, true);
  });

  // 3. Display math: \[ ... \]
  text = text.replace(/(?<!\\)\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
    if (!expr.trim()) return _m;
    return stashMath(expr, true);
  });

  // 4. Standalone LaTeX math environments without $$ wrapper
  text = text.replace(
    /\\begin\{(equation\*?|align\*?|aligned|gather\*?|cases|split|multline\*?|subequations|p?b?B?v?V?matrix|smallmatrix)\}[\s\S]*?\\end\{\1\}/g,
    (match) => stashMath(match, true)
  );

  // 5. Inline math: \( ... \)
  text = text.replace(/(?<!\\)\\\(([^\n]+?)\\\)/g, (_m, expr: string) => {
    if (!expr.trim()) return _m;
    return stashMath(expr, false);
  });

  // 6. Inline math: $ ... $ (supports pure numbers like $1.22$, \vec, \sqrt, \left|, escaped \$, single-char $E$)
  text = text.replace(
    /(?<!\\)\$(?!\s)((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/g,
    (match, expr: string) => {
      const trimmed = expr.trim();
      if (!trimmed) return match;
      return stashMath(trimmed, false);
    }
  );

  // 7. Obsidian / Typora ==highlight== syntax (safe because code & math are already stashed)
  text = text.replace(/(?<!\\)==(?!\s)([^\n=]+?)(?<!\s)==/g, '<mark>$1</mark>');

  // 8. Restore code blocks & inline code so `marked` highlights them normally
  const prepared = text.replace(/XMDCODE(\d+)X/g, (_m, idx: string) => codeStash[Number(idx)] ?? '');

  return { prepared, mathStash };
}

// Cache rendered KaTeX HTML across edits/switches (cuts formula sheet render & split-typing time dramatically)
const katexCache = new Map<string, string>();
const MAX_KATEX_CACHE = 800;

function renderStashedMath(item: StashedMath): string {
  const cacheKey = `${item.display ? 'D' : 'I'}:${item.expr}`;
  const cached = katexCache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const rendered = katex
      .renderToString(item.expr, {
        displayMode: item.display,
        throwOnError: false,
        strict: false,
        trust: false,
        output: 'html',
        macros: { ...KATEX_MACROS },
      })
      // Keep rendered math single-line so nothing downstream can misinterpret embedded SVG newlines
      .replace(/\r?\n/g, ' ');

    const html = item.display ? `<span class="md-math-block">${rendered}</span>` : rendered;
    if (katexCache.size >= MAX_KATEX_CACHE) {
      const firstKey = katexCache.keys().next().value;
      if (firstKey !== undefined) katexCache.delete(firstKey);
    }
    katexCache.set(cacheKey, html);
    return html;
  } catch {
    return `<code>${escapeHtml(item.expr)}</code>`;
  }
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

  const { prepared, mathStash } = protectMathBeforeMarkdown(markdown);
  const marked = new Marked({ gfm: true, breaks: false });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        const plainText = inner
          .replace(/XMDMATH(\d+)X/g, (_m, idx: string) => {
            const item = mathStash[Number(idx)];
            return item ? readableMathPreview(item.expr) : '';
          })
          .replace(/<[^>]+>/g, '')
          .trim();
        const id = slugify(plainText, slugSeen);
        if (depth >= 1 && depth <= 3) {
          headings.push({ id, text: plainText, level: depth });
        }
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
      blockquote({ tokens }) {
        const body = this.parser.parse(tokens);
        const match = body.match(/^\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n<]+))?(?:<br\s*\/?>|\n)?([\s\S]*?)<\/p>([\s\S]*)$/i);
        if (match) {
          const kind = match[1].toUpperCase();
          const meta = CALLOUT_META[kind] || CALLOUT_META.NOTE;
          const title = (match[2] || '').trim() || meta.label;
          const firstPara = (match[3] || '').trim();
          const rest = (match[4] || '').trim();
          const contentHtml = `${firstPara ? `<p>${firstPara}</p>` : ''}${rest}`;
          return `<div class="md-callout ${meta.cls}"><div class="md-callout-title">${escapeHtml(title)}</div><div class="md-callout-body">${contentHtml}</div></div>\n`;
        }
        return `<blockquote>${body}</blockquote>\n`;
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

  const rawHtml = marked.parse(prepared) as string;

  // Sanitize user Markdown HTML FIRST, before restoring vetted KaTeX (trust: false) output,
  // so DOMPurify never strips KaTeX SVG path attributes or MathML elements while all
  // user-supplied Markdown/HTML remains strictly sanitized against XSS.
  const safeHtml = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['details', 'summary', 'mark', 'kbd', 'sub', 'sup', 'abbr'],
    ADD_ATTR: ['data-copy-code', 'data-mermaid', 'data-task-index', 'target', 'rel', 'aria-hidden', 'open', 'title'],
  });

  const html = safeHtml.replace(/XMDMATH(\d+)X/g, (_m, idx: string) => {
    const item = mathStash[Number(idx)];
    return item ? renderStashedMath(item) : '';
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
