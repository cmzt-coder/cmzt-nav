# 本地运行与部署

`nav3-dev` 是独立的 CMZT 开发实例，基于上游 `liuzi6612/nav` 的提交 `2c1e2dda24ba25ae8c7214abf109dd4b3de6d208`。源码许可与开发入口见 [README.md](../README.md)，目录规约见 [structure.md](structure.md)，品牌素材见 [brand.md](brand.md)。

## 本地服务

macOS 用户级任务 `com.luzhentian.nav3.dev` 在 `127.0.0.1:7003` 提供 `dist/browser/` 中的静态文件。以下命令在 `nav3-dev` 根目录执行。

```bash
npm run build
launchctl print "gui/$(id -u)/com.luzhentian.nav3.dev"
launchctl kickstart -k "gui/$(id -u)/com.luzhentian.nav3.dev"
curl -I http://127.0.0.1:7003/
```

已配置本机 LaunchAgent 时，可用以下命令停止服务或重新载入服务。停止后若要恢复服务，使用 `bootstrap`。

```bash
# 停止
launchctl bootout "gui/$(id -u)/com.luzhentian.nav3.dev"
# 重新载入
launchctl bootstrap "gui/$(id -u)" "$PWD/.local/run/com.luzhentian.nav3.dev.plist"
```

未配置 LaunchAgent 的环境可在构建后使用 `npm run local`。本地开发可使用 `npm start`，它同样使用 `7003`，需先释放该端口。

## 构建与检查

```bash
npm run typecheck   # 生成入口后做 TypeScript 类型检查
npm run lint        # oxlint 检查 src、scripts、tests
npm test            # node --test tests/*.test.mjs
npm run build       # 输出 dist/browser/
```

- `npm run build` 输出 `dist/browser/`，供本地服务、Vercel 和 Netlify 使用；`npm run build-gh-pages` 输出 `dist-pages/browser/`（相对基路径），仓库工作流在推送后把该目录发布到 `gh-pages` 分支。
- 构建前 `scripts/prepare.mjs` 会读取 `data/*.json`，生成 `src/index.html` 与 `src/generated/`，这两处都是生成物，不进入 Git。
- 若 `ng build` 在本机异常退出（如 `Abort trap: 6`），改用本机终端执行同一条命令。

## 目录快照

- 来源为 2026-12-24 的公开前端快照。当前有 11 个顶层分类和 2,052 条网站记录，其中 2,051 条进入访客版。
- 快照已清理注入广告记录、收录申请分类、营销组件和统计配置。目录内的第三方站点链接照常展示。
- 静态服务器支持 `GET` 和 `HEAD`。由于网站图标及部分外观资源来自第三方，断网时个别资源会使用页面内的回退样式。
