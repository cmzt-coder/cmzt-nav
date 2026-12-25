# 目录规约

`nav3-dev` 的顶层目录按「代码 / 运行时资源 / 设计源稿 / 数据 / 脚本 / 文档」分工。新增文件先对照本页找归属，再动手。

```text
nav3-dev/
├── README.md / README_EN.md / LICENSE
├── docs/                    # 说明文档：operations 运维、brand 品牌、structure 本页
├── design/                  # 设计师交付源稿（只读，不进构建）
│   ├── a-index/             # A 页侧索引
│   ├── b-ligature/          # B 合字书签
│   ├── icons/{categories,actions}/
│   ├── preview.html         # 两套方案对比预览
│   └── README.md            # 设计交付说明
├── data/                    # 站点数据（唯一来源）：db / settings / search / tag / component
├── public/                  # 运行时静态资源，路径即站点根 URL，不要随意改名
│   ├── favicon.ico / manifest.webmanifest
│   ├── brand/               # brand/index、brand/categories、brand/cmzt-icons.svg
│   └── icons/               # PWA 192 / 512 与 maskable
├── scripts/
│   ├── prepare.mjs          # 构建前生成 src/index.html 与 src/generated/（入口，勿改名）
│   ├── serve-local.mjs      # 本地静态服务（launchd 指向，勿改名）
│   ├── lib/directory.mjs    # 访客目录投影逻辑
│   └── brand/sync-icons.mjs # 设计源稿 → public 品牌素材
├── tests/                   # Node 测试（node --test tests/*.test.mjs）
├── src/
│   ├── app/
│   │   ├── app.component.* / app.config.ts / app.routes.ts
│   │   ├── core/            # 状态与设施：constants、locale、services、store、types、utils
│   │   ├── shared/          # 通用 UI：cmzt-icon、logo、footer、fixbar、no-data、pipes 等
│   │   ├── features/
│   │   │   ├── directory/   # 目录浏览：sidebar、class-tabs、breadcrumb、web-more-menu
│   │   │   ├── navigation/  # 网站列表：card、web-list、tag-list
│   │   │   ├── search/      # 搜索：search
│   │   │   └── widgets/     # 首页小组件：calendar、countdown、holiday 等
│   │   └── themes/          # 六套展示主题：light、mobile、shortcut、side、sim、super
│   ├── assets/fonts/        # 字体
│   ├── styles/              # 全局样式入口 index.scss 与 dark / nprogress / tailwind
│   ├── generated/           # 生成物，已忽略
│   ├── index.template.html  # 页面模板，prepare 写槽位生成 src/index.html
│   └── main.ts
└── 根目录工具配置（angular.json、tsconfig.json、package.json 等）
```

## 归属规则

- **新素材**：先放进 `design/<方案>/`（源稿），再用 `scripts/brand/sync-icons.mjs` 同步到 `public/`；不要直接只改 `public/`。
- **新数据**：只改 `data/*.json`；`src/generated/`、`src/index.html` 由 `scripts/prepare.mjs` 生成，不改。
- **新代码**：业务模块进 `src/app/features/<领域>/`；跨模块复用的展示组件进 `src/app/shared/`；状态、工具、类型进 `src/app/core/`。
- **新脚本**：构建/运维入口放 `scripts/` 根且保持文件名稳定；其余按用途进 `scripts/lib/`、`scripts/brand/`；测试放 `tests/`。
- **新文档**：放 `docs/`，并在本页或 README 补一行入口。
- **样式**：全局样式放 `src/styles/`；组件样式与组件同目录；新的全局入口改动需同步 `angular.json` 的 `styles`。
- 组件导入统一使用 `@/` 别名（指向 `src/app/`）；生成物仍可用 `src/generated/...`。改目录后记得同步 `tsconfig.json` 的 `paths`。
