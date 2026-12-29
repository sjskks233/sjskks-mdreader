export type ThemeId =
  | 'sjskks-ivory'
  | 'sjskks-glass'
  | 'sjskks-obsidian'
  | 'silk'
  | 'retro'
  | 'nord'
  | 'dim'
  | 'coffee';

export type ViewMode = 'read' | 'split' | 'focus';
export type FontFamily = 'sans' | 'serif' | 'mono';
export type WidthPreset = 'narrow' | 'medium' | 'wide';

export type DocSource = 'local' | 'folder' | 'github';

export interface MarkdownDoc {
  id: string;
  title: string;
  path: string; // e.g. "欢迎使用.md" or "notes/tech.md"
  diskPath?: string; // Absolute OS path when opened in Desktop App
  content: string;
  updatedAt: number;
  source: DocSource;
  sha?: string; // GitHub blob SHA when synced
  dirty?: boolean;
}

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export interface ReaderSettings {
  theme: ThemeId;
  fontFamily: FontFamily;
  fontSize: number; // 14 - 21
  width: WidthPreset;
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  dir: string;
  token: string;
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  desc: string;
  dark: boolean;
  barColor: string;
  swatches: [string, string, string];
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'sjskks-ivory',
    name: '暖白纸感',
    desc: '克制书刊默认',
    dark: false,
    barColor: '#ffffff',
    swatches: ['#fafaf8', '#0e1013', '#10ddc4'],
  },
  {
    id: 'sjskks-glass',
    name: '流光玻璃',
    desc: '动态磨砂壁纸',
    dark: false,
    barColor: '#f2f5f7',
    swatches: ['#dceef0', '#0e1013', '#10ddc4'],
  },
  {
    id: 'sjskks-obsidian',
    name: '深邃曜黑',
    desc: '低眩光护眼暗色',
    dark: true,
    barColor: '#131820',
    swatches: ['#0c0f14', '#e8edf5', '#10ddc4'],
  },
  {
    id: 'silk',
    name: '丝绸暖瓷',
    desc: 'DaisyUI 极简雅白',
    dark: false,
    barColor: '#f7f5f3',
    swatches: ['#f7f5f3', '#1c1c29', '#3b3759'],
  },
  {
    id: 'nord',
    name: '北欧极光',
    desc: 'DaisyUI 清冷灰蓝',
    dark: false,
    barColor: '#eceff4',
    swatches: ['#eceff4', '#2e3440', '#5e81ac'],
  },
  {
    id: 'retro',
    name: '复古羊皮',
    desc: 'DaisyUI 暖纸卷',
    dark: false,
    barColor: '#ece3ca',
    swatches: ['#ece3ca', '#2e282a', '#ef9995'],
  },
  {
    id: 'dim',
    name: '静谧柔暗',
    desc: 'DaisyUI 柔和夜蓝',
    dark: true,
    barColor: '#2a303c',
    swatches: ['#2a303c', '#b2ccd6', '#9fe88d'],
  },
  {
    id: 'coffee',
    name: '深夜咖啡',
    desc: 'DaisyUI 暖褐暗调',
    dark: true,
    barColor: '#20161f',
    swatches: ['#20161f', '#c59f60', '#db924b'],
  },
];
