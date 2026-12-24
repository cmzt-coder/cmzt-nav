# CMZT 本地只读导航

本目录是 `nav3-dev` 独立开发实例，基于上游开源项目 [liuzi6612/nav](https://github.com/liuzi6612/nav) 的 `main` 分支提交 `2c1e2dda24ba25ae8c7214abf109dd4b3de6d208`，用于个人本地只读浏览。原始 `nav3-local` 保留为未修改基线，本项目的品牌、页面和后续修改都在 `nav3-dev` 中进行。

上游代码继续采用 GPL-3.0 许可证，详见 `LICENSE`。CMZT 品牌仅替换本项目自身的名称和视觉资源，不改变上游版权归属。

## CMZT 品牌

- 徽标、浅色与深色字标位于 `public/brand/`，全部为本地 SVG 路径，不依赖外部字体或图片服务。
- PWA 图标位于 `public/icons/`，Apple Touch Icon 位于 `public/brand/cmzt-apple-touch-icon.png`。
- `node scripts/generate-brand-icons.mjs` 可从 `cmzt-mark.svg` 重新生成 PNG 图标。
- 侧栏、首页主 Logo、加载页、页脚、页面元数据与 PWA 清单均使用 CMZT 品牌。
- 首页右上角的上游 GitHub 悬浮入口及 `icon-git` 组件已移除。页脚中保留 GPL 署名链接，目录快照中的 GitHub 网站记录保持原样。
- 构建初始化脚本会在每次运行时重新应用 CMZT 品牌配置，避免 `npm run build` 恢复上游名称或旧 Logo。

## 本地数据

- 数据快照来源：2026-12-24 线上公开前端 bundle。
- 清理后共有 2,052 条网站记录；其中 2,051 条对未登录访客可见，1 条为上游快照中的 `ownVisible` 私有记录，共 11 个顶层分类。
- 已删除 2 条注入的广告/隐藏推广项：内部 ID `10229`、`11009`。
- 已删除“申请收录”投稿分类（ID `235`）。
- 已删除广告组件、捐赠二维码和营销 Banner：组件 ID `-6`、`-9`、`-4`，并清空各主题的推广图片数组。
- 已移除 Google AdSense、51.la、百度统计配置；Cloudflare Insights 是原站边缘节点的自动注入，本项目不含该逻辑。
- 目录快照中原本收录的“发现导航”及 GitHub 第三方网站记录属于导航内容，不随项目品牌替换而改写。

## 只读与运行边界

- 本地路由不包含 `/system` 管理后台，不提供新增、编辑、删除、移动、登录或投稿入口。
- 固定 `isLogin = false`，不读取浏览器里遗留的 GitHub Token。
- 停用会向原站 `api.nav3.cn` 发起 POST 的新闻组件和用户采集入口。
- 本地静态服务器只处理 `GET` / `HEAD`，监听 `127.0.0.1:7003`。
- 站点图标、目录网站图标及部分装饰图片仍可能引用外部资源，因此不是完整离线包。
- 只有主动点击的外部导航链接会访问对应第三方网站。

## 运行与重启

当前实例由 macOS 用户级 `launchd` 任务 `com.luzhentian.nav3.dev` 托管：

```bash
cd /Users/luzhentian/lzt/codex/lzt-nav/nav3-dev
launchctl print gui/$(id -u)/com.luzhentian.nav3.dev
launchctl kickstart -k gui/$(id -u)/com.luzhentian.nav3.dev
curl -I http://127.0.0.1:7003/
```

访问：

```text
http://127.0.0.1:7003/#/
```

手动前台运行可使用：

```bash
NAV3_PORT=7003 node scripts/serve-local.mjs
```

原 `nav3-local` 的 `127.0.0.1:7002` 服务独立运行，本项目修改或重启不会影响它。

## 重新构建

```bash
node scripts/generate-brand-icons.mjs
npm run build
```

构建输出在 `dist/browser`。`npm run build` 会先应用本地只读与 CMZT 品牌清理规则，再生成 `src/index.html` 和前端产物。当前机器全局 `pnpm` 为 11.x，与项目锁定的 pnpm 10 不一致，使用它会触发依赖目录重整；直接使用现有 `npm` 和已安装依赖即可。
