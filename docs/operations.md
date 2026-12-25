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

## AI 找站（本地版）

1. 打开 `http://127.0.0.1:7003/admin/ai`，填入 DeepSeek API Key 和模型 ID。默认模型为 `deepseek-flash`，AI 默认关闭。
2. 点「测试连接」核对凭据与模型 ID。测试使用表单里尚未保存的值，只读模型列表，不发起生成请求。
3. 勾选启用后保存，刷新前台。`Enter` 仍按当前引擎普通搜索；点击「AI 找站」或按 `⌘/Ctrl + Enter` 才会发送问题。切到「AI 问答」会另发一次非联网请求。

- 模型配置保存在 `.local/admin/ai-config.json`（文件权限 `0600`，不进入 Git 或静态构建），不随目录快照回退。留空保留 Key；「清除 API Key」确认后会删除已保存的 Key 并停用 AI。
- 「本站推荐」只向 DeepSeek 提供提交的问题和至多 12 个访客可见候选的名称、分类与简介，不发送候选网址。返回链接由本站目录生成。「AI 问答」不附带目录或联网工具。不要提交隐私或密钥；使用模型可能产生费用。
- 免登录 AI 接口仅面向本机使用，全站共享每分钟 10 次、同时 2 次生成请求的上限。纯静态部署不显示 AI 入口。不应把现有本地服务开放到公网供匿名访客使用。

## 首页检索历史

- Side 首页记录主动提交的站内搜索和 AI 找站；不记录打字过程或外部搜索引擎的检索。历史只保存在当前浏览器，不写入后台，也不跨设备同步。相同关键词合并计次，点击条目会按上次使用的模式回查。
- 卡片默认按最近时间排序，可切换为按次数排序；同次数时最近的在前。最多展示 10 条，卡片内一次显示 5 条。
- Side 的 AI 结果覆盖首页卡片，背景卡片和快捷站点保留原位；Shortcut 桌面使用浮层，手机使用底部面板。

## Side 首页与分类

- Side 首页（`/#/side`）显示搜索、小组件和置顶快捷站点，不默认展示上次浏览的分类。选择侧栏分类后，内容区切换为分类列表页；点击侧栏「首页」返回。桌面点击左上角 CMZT 标识可展开或收起侧栏；手机通过「目录」选择分类，选定后自动收起。
- 分类可用 `/#/side?id=<分类 ID>&parent=<一级分类 ID>` 直接打开，支持刷新与浏览器前进、后退。旧的 `?id=` 分类链接仍可使用；带 `parent` 可区分在不同一级目录下重用的分类 ID。站内搜索使用独立结果区，保留搜索框和浏览器本地历史。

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
