import type { GitHubSyncConfig, MarkdownDoc, ReaderSettings } from '../types';
import { SAMPLE_DOCS } from '../data/samples';

const DOCS_KEY = 'sjskks-mdreader:docs:v1';
const SETTINGS_KEY = 'sjskks-mdreader:settings:v1';
const ACTIVE_KEY = 'sjskks-mdreader:active:v1';
const GH_KEY = 'sjskks-mdreader:github:v1';

export const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'sjskks-ivory',
  fontFamily: 'sans',
  fontSize: 16,
  width: 'medium',
};

export function loadDocs(): MarkdownDoc[] {
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MarkdownDoc[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return SAMPLE_DOCS;
}

export function saveDocs(docs: MarkdownDoc[]): void {
  try {
    // Persist local & github docs cleanly; keep folder docs out of permanent localStorage quota if huge
    const storable = docs.filter((d) => d.source !== 'folder');
    if (storable.length > 0) {
      localStorage.setItem(DOCS_KEY, JSON.stringify(storable));
    }
  } catch {
    // storage quota fallback
  }
}

export function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadActiveDocId(): string {
  try {
    return localStorage.getItem(ACTIVE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveActiveDocId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // ignore
  }
}

export function loadGitHubConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(GH_KEY);
    if (raw) {
      return {
        owner: '',
        repo: '',
        branch: 'main',
        dir: '',
        token: '',
        ...JSON.parse(raw),
      };
    }
  } catch {
    // ignore
  }
  return { owner: '', repo: '', branch: 'main', dir: '', token: '' };
}

export function saveGitHubConfig(cfg: GitHubSyncConfig): void {
  try {
    localStorage.setItem(GH_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}
