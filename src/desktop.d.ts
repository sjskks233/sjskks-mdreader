import type { MarkdownDoc } from './types';

export interface SjskksDesktopAPI {
  isElectron: boolean;
  platform: string;
  openFiles: () => Promise<MarkdownDoc[]>;
  openFolder: () => Promise<{ folderName: string; docs: MarkdownDoc[] } | null>;
  writeFile: (diskPath: string, content: string) => Promise<boolean>;
  saveAs: (suggestedName: string, content: string) => Promise<string | null>;
  getPendingFiles: () => Promise<MarkdownDoc[]>;
  onOpenFiles: (callback: (docs: MarkdownDoc[]) => void) => () => void;
}

declare global {
  interface Window {
    sjskksDesktop?: SjskksDesktopAPI;
  }
}
