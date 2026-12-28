# sjskks mdreader

极简、高级、双端适配的 Markdown 阅读与轻写作应用程序（**Windows 桌面端 `.exe` + Android 原生工程 `.apk` + 离线 PWA**），融合 **SiliconScale 流体玻璃态美学** 与 **DaisyUI v5**。

## 特性

- **6 套精选阅读氛围**：暖白纸感（默认）、柔和流光玻璃（`bg-blur.mp4`）、深邃曜黑、复古羊皮、北欧极光、深夜咖啡。
- **120fps 顺滑阅读与克制动效**：`rAF + GPU scaleX` 零重渲染阅读进度条、右侧大纲青色滑动指示条、弹窗缩放浮入、勾选微弹跳、Mermaid 图表淡入。
- **书刊级排版引擎**：GFM 表格、可交互任务清单、语法高亮（一键复制）、KaTeX 数学公式、Mermaid 流程图按需渲染、PDF / `.md` 导出。
- **三端运行形态**：
  - **Windows 桌面程序**：本机直接输出 `release/win-unpacked/sjskks mdreader.exe`，支持原生文件/文件夹读写与双击 `.md` 打开；
  - **Android 原生应用**：已生成 `android/` Capacitor 工程与全套定制图标，支持 Android Studio 直接出包或由 `.github/workflows/build-apps.yml` 云端自动编译 `.apk`；
  - **离线 PWA**：内置 `sw.js` 离线缓存与 `manifest.webmanifest`，电脑与手机浏览器均可直接安装为独立桌面应用。

## 常用命令

```bash
pnpm install
pnpm run dev             # 启动本地开发预览
pnpm run build           # TypeScript 校验并构建 dist/
pnpm run build:win:local # 本机秒速打包 release/win-unpacked/sjskks mdreader.exe
pnpm run cap:sync        # 同步 dist/ 到 Capacitor Android 原生工程
```

## GitHub Actions 云端自动出双端安装包

仓库已内置两套工作流：
- `.github/workflows/deploy-pages.yml`：推送 `main` 自动发布在线 PWA（电脑 + 手机直接安装）。
- `.github/workflows/build-apps.yml`：手动触发或打 `v*` 标签，云端自动编译 **Windows `.exe`** 与 **Android `.apk`** 安装包供直接下载。
