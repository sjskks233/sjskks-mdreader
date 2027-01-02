import type { MarkdownDoc } from '../types';

const now = Date.now();

export const SAMPLE_DOCS: MarkdownDoc[] = [
  {
    id: 'welcome-md',
    title: '欢迎使用 sjskks mdreader',
    path: '欢迎使用 sjskks mdreader.md',
    source: 'local',
    updatedAt: now,
    content: `# 欢迎使用 sjskks mdreader

> 一款克制、高级、专注阅读质感与轻写作体验的双端 Markdown 工作室。

你可以直接把本地任意 \`.md\` 文件拖进窗口，在电脑端挂载整个本地文件夹，或通过免费的 **GitHub 私有仓库** 在电脑与手机之间同步笔记。

---

## 核心体验一览

- [x] **书刊级阅读排版**：支持暖白纸感、动态流光玻璃、深邃曜黑及 DaisyUI 精选阅读主题
- [x] **无打扰三模式**：顶部胶囊一键切换「阅读 / 分屏 / 专注」，支持 \`Ctrl + K\` 极速检索
- [x] **桌面与移动双端适配**：桌面常驻侧栏与悬浮大纲，手机自动切换优雅抽屉与底部栏，支持安装为 PWA
- [ ] 点击上方「同步」绑定你的 GitHub 私有仓库，开启零服务器跨端同步

---

## 技术内容渲染示范

### 1. 代码高亮与一键复制

\`\`\`typescript
interface ReaderTheme {
  id: 'sjskks-ivory' | 'sjskks-glass' | 'sjskks-obsidian';
  accent: '#10ddc4';
  readable: true;
}

export function greet(reader: string): string {
  return \`Welcome to sjskks mdreader, \${reader}.\`;
}
\`\`\`

### 2. 完整 LaTeX 数学公式（含表格内矢量 / 根号 / 伸缩括号）

行内公式如欧拉恒等式 $e^{i\\pi} + 1 = 0$，完整支持 \`$...$\`、\`$$...$$\`、\`\\(...\\)\`、\`\\[...\\]\` 以及独立 \`\\begin{align}\` 数学环境：

$$
\\oint \\vec{E} \\cdot \\mathrm{d}\\vec{S} = \\frac{1}{\\varepsilon_0}\\sum q_i, \\qquad
E = \\sqrt{\\frac{\\mu_0}{\\varepsilon_0}} H
$$

| 物理定律 / 现象 | 标准矢量与根号公式 | 说明 |
| :--- | :--- | :--- |
| 平面电磁波振幅比 | $E = \\sqrt{\\frac{\\mu_0}{\\varepsilon_0}} H$ | 含分数根号与下标 |
| 坡印廷矢量 | $\\vec{S} = \\vec{E} \\times \\vec{H}$ | 含 \`\\vec\` 箭头 |
| 牛顿环暗环半径 | $r_k = \\sqrt{k R \\lambda}$ | 含根号 SVG |
| 伸缩括号与绝对值 | $\\left(\\frac{\\mu_0}{\\varepsilon_0}\\right)^{1/2},\\; |\\vec{E}|$ | 含 \`\\left( \\right)\` 与绝对值竖线 |

> [!TIP] 学术笔记增强
> 已内置支持 **GitHub Callout 提示框**（\`NOTE / TIP / IMPORTANT / WARNING / CAUTION\`）、==荧光高亮==、上下标（H<sub>2</sub>O / 10<sup>-6</sup>）、可折叠解析块（\`<details>\`）以及图片点击放大预览。

<details>
<summary>点击展开折叠解析示例</summary>

在整理习题与推导过程时，可以用 \`<details>\` 把答案收起来，复习时先思考再点击展开核对。

</details>

### 3. 流程图（Mermaid 按需渲染）

\`\`\`mermaid
flowchart LR
  A[本地 .md 文件 / 文件夹] --> B[sjskks mdreader]
  C[手机 PWA] <--> D[(GitHub 私有仓库)]
  B <--> D
  B --> E[沉浸阅读 / PDF 导出]
\`\`\`

### 4. 快捷键速查

| 快捷键 | 功能说明 |
| :--- | :--- |
| \`Ctrl + K\` | 快速搜索与切换文档 |
| \`Ctrl + S\` | 保存当前文档（本地文件夹直接写回磁盘） |
| \`Ctrl + 1 / 2 / 3\` | 切换「阅读 / 分屏 / 专注」模式 |
| \`Esc\` | 退出专注模式或关闭弹窗 |
`,
  },
  {
    id: 'editorial-notes-md',
    title: '极简阅读与写作规范',
    path: '极简阅读与写作规范.md',
    source: 'local',
    updatedAt: now - 3600_000,
    content: `# 极简阅读与写作规范

好的文档工具应当在你需要专注时**退居幕后**，只留下清晰的字距、克制的留白与舒适的对比度。

## 排版建议

1. **短段落优于文字墙**：每段控制在 2–4 行，手机竖屏阅读更轻松。
2. **用标题建立层级**：一级标题用于文题，二级、三级标题会自动生成右侧悬浮目录大纲。
3. **善用引用与表格**：关键结论用引用块突出，多维对比用表格一目了然。

> 少即是多。当界面不再喧宾夺主，思考本身才会浮现出来。

## 主题搭配推荐

- **白天长文**：\`暖白纸感\` 或 \`北欧极光\`，配合「书刊衬线」字体；
- **放松浏览**：\`流光玻璃\`，柔和动态磨砂壁纸透出微光；
- **夜间阅读**：\`深邃曜黑\` 或 \`深夜咖啡\`，低蓝光不刺眼。
`,
  },
];
