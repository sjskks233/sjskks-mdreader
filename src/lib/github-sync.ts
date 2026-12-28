import type { GitHubSyncConfig, MarkdownDoc } from '../types';

// Zero-server cross-device sync using GitHub REST API (supports UTF-8 / CJK filenames & content)

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64Utf8(b64: string): string {
  const cleaned = b64.replace(/\s/g, '');
  const bin = atob(cleaned);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodePath(p: string): string {
  return p
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function makeHeaders(token: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

interface GitHubContentItem {
  type: 'file' | 'dir';
  name: string;
  path: string;
  sha: string;
  content?: string;
}

export async function pullFromGitHub(cfg: GitHubSyncConfig): Promise<MarkdownDoc[]> {
  const owner = cfg.owner.trim();
  const repo = cfg.repo.trim();
  const branch = cfg.branch.trim() || 'main';
  const dir = cfg.dir.trim().replace(/^\/+|\/+$/g, '');

  if (!owner || !repo) {
    throw new Error('请先填写 GitHub 用户名（owner）和仓库名（repo）');
  }

  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents`;
  const listUrl = `${baseUrl}${dir ? `/${encodePath(dir)}` : ''}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(listUrl, { headers: makeHeaders(cfg.token) });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`拉取失败 (${res.status})：请检查仓库名、分支或 Token 权限${errText ? ` · ${errText.slice(0, 80)}` : ''}`);
  }

  const items = (await res.json()) as GitHubContentItem[];
  if (!Array.isArray(items)) {
    throw new Error('指定路径不是文件夹');
  }

  const mdFiles = items.filter((it) => it.type === 'file' && /\.(md|markdown)$/i.test(it.name)).slice(0, 60);
  const docs: MarkdownDoc[] = [];

  for (const file of mdFiles) {
    const fRes = await fetch(
      `${baseUrl}/${encodePath(file.path)}?ref=${encodeURIComponent(branch)}`,
      { headers: makeHeaders(cfg.token) }
    );
    if (!fRes.ok) continue;
    const detail = (await fRes.json()) as GitHubContentItem;
    const content = detail.content ? fromBase64Utf8(detail.content) : '';
    docs.push({
      id: `github:${owner}/${repo}/${file.path}`,
      title: file.name.replace(/\.(md|markdown)$/i, ''),
      path: file.path,
      content,
      updatedAt: Date.now(),
      source: 'github',
      sha: detail.sha,
      dirty: false,
    });
  }

  return docs;
}

export async function pushDocToGitHub(
  cfg: GitHubSyncConfig,
  doc: MarkdownDoc
): Promise<{ sha: string; path: string }> {
  const owner = cfg.owner.trim();
  const repo = cfg.repo.trim();
  const branch = cfg.branch.trim() || 'main';
  const dir = cfg.dir.trim().replace(/^\/+|\/+$/g, '');

  if (!owner || !repo || !cfg.token.trim()) {
    throw new Error('推送需要填写用户名、仓库名以及具有 Contents 读写权限的 GitHub Token');
  }

  const fileName = doc.path.endsWith('.md') ? doc.path.split('/').pop() || `${doc.title}.md` : `${doc.title}.md`;
  const remotePath = doc.source === 'github' ? doc.path : dir ? `${dir}/${fileName}` : fileName;
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(remotePath)}`;

  // Check remote SHA if we don't have one yet so updates don't 422 conflict
  let sha = doc.sha;
  if (!sha) {
    const check = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: makeHeaders(cfg.token),
    });
    if (check.ok) {
      const existing = (await check.json()) as GitHubContentItem;
      sha = existing.sha;
    }
  }

  const body: Record<string, string> = {
    message: `docs: update ${fileName} via sjskks mdreader`,
    content: toBase64Utf8(doc.content),
    branch,
  };
  if (sha) body.sha = sha;

  const putRes = await fetch(url, {
    method: 'PUT',
    headers: {
      ...makeHeaders(cfg.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    throw new Error(`推送失败 (${putRes.status})${errText ? `：${errText.slice(0, 90)}` : ''}`);
  }

  const data = (await putRes.json()) as { content?: { sha?: string; path?: string } };
  return {
    sha: data.content?.sha || sha || '',
    path: data.content?.path || remotePath,
  };
}
