# CMZT 导航

> 修改声明：本项目基于 [liuzi6612/nav](https://github.com/liuzi6612/nav) 修改，修改日期为 2026-12-24，整体仍以 GPL-3.0 许可证发布。

CMZT 是基于 Angular 的静态只读导航站，支持分类浏览、站内搜索、标签、六种展示主题和移动端 PWA。中文文档为主，另有 [英文说明](README_EN.md)。

## 本地开发

使用 Node.js 22 和 pnpm 10 安装依赖。以下命令在项目根目录执行。

```bash
pnpm install --frozen-lockfile
npm run build
npm run local
```

首页为 `http://127.0.0.1:7003/#/`。开发时可用 `npm start` 启动 Angular 开发服务器。macOS 启停方式见 [docs/operations.md](docs/operations.md)，品牌与图标规范见 [docs/brand.md](docs/brand.md)，目录规约见 [docs/structure.md](docs/structure.md)。

## 数据如何到达页面

1. 维护者编辑 `data/*.json`。`db.json` 保存三级分类与网站，`settings.json` 保存主题和品牌，`search.json`、`tag.json` 和 `component.json` 分别维护搜索引擎、标签和首页组件。
2. `scripts/prepare.mjs` 读取这些配置并生成 `src/index.html` 和 `src/generated/`。目录投影保持原顺序，添加面包屑，以 `ownVisible` 过滤网站及整个隐藏分类。同一份访客数据用于网站计数和可选的 SEO 内容。生成文件由脚本维护，源数据保留原有层级和隐藏标记。
3. `src/app/core/store/index.ts` 将访客目录和配置交给 Angular 状态层。`src/app/core/services/common.ts` 按路由参数切换分类和搜索结果。`src/app/app.routes.ts` 为 `/side`、`/light`、`/sim`、`/super`、`/shortcut`、`/app` 提供展示路由，并用 `settings.theme` 作为首页默认主题。
4. `ng build` 将页面、配置和 `public/` 下的品牌资源输出为静态站点。浏览器保留明暗模式、语言、搜索引擎等本地偏好。

`ownVisible` 控制静态站点生成范围。维护用 `data/db.json` 包含完整快照，能访问源码的人可看到其中的原始记录。

## 常见二开入口

| 想改什么 | 入口 |
| --- | --- |
| 新增或调整目录网站 | `data/db.json`，保留已有 ID 及 `nav` 顺序，需要标签时同步核对 `data/tag.json` |
| 更换 Logo 和图标 | `design/`（源稿）、`public/brand/`（运行时）、`data/settings.json`、`data/search.json`，分类图标 ID 映射在 `src/app/shared/cmzt-icon/` |
| 调整页面或组件 | `src/app/themes/` 对应主题；目录、搜索、卡片在 `src/app/features/`，通用组件在 `src/app/shared/`，状态与工具在 `src/app/core/` |

## 验证与部署

- `npm run typecheck`、`npm run lint`、`npm test` 检查类型、源码和访客目录投影。
- `npm run build` 输出 `dist/browser/`，供本地服务、Vercel 和 Netlify 使用。
- `npm run build-gh-pages` 输出 `dist-pages/browser/`，使用相对基路径。仓库现有工作流在推送后将该目录发布到 `gh-pages` 分支。
- 原项目版权和再分发条款见 [LICENSE](LICENSE)。
