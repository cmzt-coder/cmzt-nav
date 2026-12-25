# CMZT 品牌与图标

品牌标识为 **A「页侧索引」**，B「合字书签」保留为设计备选。两套方案对比与用法见 [design/preview.html](../design/preview.html)、[design/README.md](../design/README.md)。

## 目录分工

- `design/a-index/` 是现用的 A「页侧索引」设计源稿；`design/b-ligature/` 是 B「合字书签」备选；`design/icons/` 是两套共用的分类与操作图标。
- `public/brand/index/` 存放用于发布的字标、独标与图集 `glyphs.svg`；`public/brand/categories/` 是 11 枚一级分类图标；`public/brand/cmzt-icons.svg` 是旧版操作图标的兜底。
- `design/` 只放设计师交付的源稿；`public/` 只放浏览器可直接访问的运行时成品。改设计稿后运行 `node scripts/brand/sync-icons.mjs` 把选定素材同步到 `public/`。

换标时检查 `data/settings.json` 和 `data/search.json`。本地资源使用 `brand/...` 或 `icons/...` 相对路径，使 Pages 子路径正确加载图标。`scripts/brand/sync-icons.mjs` 同步交付原图并生成分类与操作 SVG 图集；构建直接使用当前品牌配置及 `public/manifest.webmanifest`。

## 索引签视觉规范

- 浏览器标签页使用 16 px 专用 SVG 和 ICO。展开侧栏横标高 28 px，折叠独标为 24 px。手机页头使用 24 px 横标，可用宽度低于 96 px 切换独标。启动页使用紧凑组合。
- 分类与操作图标从 `design/icons/` 同步，分别显示为 22 px 和 20 px，继承 `currentColor`。一级分类按稳定 ID 选图。浅底和深底的品牌、当前分类与键盘焦点分别使用 `#3349BE` 和 `#AEBBFF`。
- 图标组件位于 `src/app/shared/cmzt-icon/`，按 `name` 取操作图标、按 `category` 取分类图标：

```html
<cmzt-icon [category]="item.id" />
<button type="button" aria-label="搜索"><cmzt-icon name="search" /></button>
```
