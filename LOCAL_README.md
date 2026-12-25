# CMZT 本地运行与品牌维护

`nav3-dev` 是独立的 CMZT 开发实例，基于上游 `liuzi6612/nav` 的提交 `2c1e2dda24ba25ae8c7214abf109dd4b3de6d208`。源码许可与开发入口见 [README.md](README.md)。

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

## 目录快照

- 来源为 2026-12-24 的公开前端快照。当前有 11 个顶层分类和 2,052 条网站记录，其中 2,051 条进入访客版。
- 快照已清理注入广告记录、收录申请分类、营销组件和统计配置。目录内的第三方站点链接照常展示。
- 静态服务器支持 `GET` 和 `HEAD`。由于网站图标及部分外观资源来自第三方，断网时个别资源会使用页面内的回退样式。

## CMZT 品牌资源

- `design-assets/index/` 是现用的 A「页侧索引」原稿，`design-assets/ligature/` 保留 B「合字书签」备选。`public/brand/index/` 存放用于发布的字标和图标。
- 换标时检查 `data/settings.json` 和 `data/search.json`。本地资源使用 `brand/...` 或 `icons/...` 相对路径，使 Pages 子路径正确加载图标。
- `node scripts/generate-brand-icons.mjs` 同步交付原图并生成分类与操作 SVG 图集。构建直接使用当前品牌配置及 `public/manifest.webmanifest`。

## 索引签视觉规范

- 浏览器标签页使用 16 px 专用 SVG 和 ICO。展开侧栏横标高 28 px，折叠独标为 24 px。手机页头使用 24 px 横标，可用宽度低于 96 px 切换独标。启动页使用紧凑组合。
- 分类与操作图标从 `design-assets/icons/` 同步，分别显示为 22 px 和 20 px，继承 `currentColor`。一级分类按稳定 ID 选图。浅底和深底的品牌、当前分类与键盘焦点分别使用 `#3349BE` 和 `#AEBBFF`。
- 浏览两套方案及素材用法可打开 [设计预览](design-assets/index.html) 或 [使用规范](design-assets/usage.md)。

```html
<cmzt-icon [category]="item.id" />
<button type="button" aria-label="搜索"><cmzt-icon name="search" /></button>
```
