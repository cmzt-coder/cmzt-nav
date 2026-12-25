# 本地运行与部署

`nav3-dev` 是独立的 CMZT 开发实例，基于上游 `liuzi6612/nav` 的提交 `2c1e2dda24ba25ae8c7214abf109dd4b3de6d208`。源码许可与开发入口见 [README.md](../README.md)，目录规约见 [structure.md](structure.md)，品牌素材见 [brand.md](brand.md)。

## 本地服务

macOS 用户级任务 `com.luzhentian.nav3.dev` 在 `127.0.0.1:7003` 提供前台、后台和本地数据接口。以下命令在 `nav3-dev` 根目录执行。

```bash
npm run build:local
launchctl print "gui/$(id -u)/com.luzhentian.nav3.dev"
launchctl kickstart -k "gui/$(id -u)/com.luzhentian.nav3.dev"
curl http://127.0.0.1:7003/healthz
```

已配置本机 LaunchAgent 时，可用以下命令停止服务或重新载入服务。停止后若要恢复服务，使用 `bootstrap`。

```bash
# 停止
launchctl bootout "gui/$(id -u)/com.luzhentian.nav3.dev"
# 重新载入
launchctl bootstrap "gui/$(id -u)" "$PWD/.local/run/com.luzhentian.nav3.dev.plist"
```

未配置 LaunchAgent 的环境可在构建后使用 `npm run local`。本地开发可使用 `npm start`，它同样使用 `7003`，需先释放该端口。

## 本机管理后台

- 通过 `http://127.0.0.1:7003/admin` 登录。密码在 `.local/admin/admin-password.txt`，可运行 `cat .local/admin/admin-password.txt` 查看。`npm run admin:reset-password` 生成新密码，后台会话随即失效。
- `.local/admin/state.json` 保存本机目录和设置。每次成功保存会保留一份 `.local/admin/state.previous.json`。需要回退时，先停止本机服务，再运行 `npm run admin:restore`，然后重新载入服务。
- 网站挂在第三级分类下，目录管理支持在同级调整顺序，跨分类移动时会校验层级。隐藏父分类会同时隐藏其子分类和网站。站点设置保存后，通过前台首页刷新验证桌面和手机默认主题。
- 「首页置顶」位于 `http://127.0.0.1:7003/admin/pins`。可搜索目录网站，选择 Side 和/或 Shortcut，并设定两个主题共用的置顶顺序；不勾选任何主题即取消置顶。Shortcut 按排序将前 N 个站点放进桌面 Dock（N 可设为 0–20），手机版固定取前 5 个，其余显示在搜索框下方。保存后刷新前台即可生效，不用重新构建。
- 本机版在线读取公开数据，并注销该端口上的旧 Angular Service Worker。静态部署继续提供 PWA，使用构建时的 `data/*.json`，本机后台编辑保存在本机运行时快照。

## 构建与检查

```bash
npm run typecheck   # 生成入口后做 TypeScript 类型检查
npm run lint        # oxlint 检查 src、scripts、tests
npm test            # node --test tests/*.test.mjs
npm run build:local # 输出 dist-local/browser/
npm run build       # 输出 dist/browser/
```

- `npm run build` 输出 `dist/browser/`，供 Vercel 和 Netlify 使用。`npm run build-gh-pages` 输出 `dist-pages/browser/`（相对基路径），仓库工作流在推送后把该目录发布到 `gh-pages` 分支。
- 构建前 `scripts/prepare.mjs` 会读取 `data/*.json`，生成 `src/index.html` 与 `src/generated/`，这两处都是生成物，不进入 Git。
- 若 `ng build` 在本机异常退出（如 `Abort trap: 6`），改用本机终端执行同一条命令。

## 目录快照

- 来源为 2026-12-24 的公开前端快照。当前有 11 个顶层分类和 2,052 条网站记录，其中 2,051 条进入访客版。
- 快照已清理注入广告记录、收录申请分类、营销组件和统计配置。目录内的第三方站点链接照常展示。
- 网站图标及部分外观资源来自第三方，断网时个别资源会使用页面内的回退样式。

### Side 首页天气

天气卡片需访客主动点击「启用定位」，并授予浏览器定位权限。部署时使用 HTTPS；也可通过本机 `127.0.0.1` 访问。天气由 Open-Meteo 提供。上海先在浏览器本地匹配 16 个区的边界，精度不足、靠近区界时不猜测区名；本地数据未命中时，可由 BigDataCloud 查询地名。外部查询仅发送保留三位小数的坐标，不发送本站凭据，不在本站保存坐标，也不使用 IP 定位兜底。上海区界的数据来源与单独许可证见 `public/weather/ATTRIBUTION.txt`。区县标签取决于定位精度和地名数据；天气是对应坐标的预报，不代表区县内各处的实测温度。对外部署前请核对服务方使用条款，尤其不要把个人使用的天气端点用于商业部署。
