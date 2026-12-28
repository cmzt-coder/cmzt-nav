import type { INavProps } from '../../core/types/index'

// 原型中的编辑简介按父、子分类 ID 绑定，避免同名分类串用。
const aiDescriptions = new Map<number, string>([
  [253, '与助手对话、比较模型回答，或查找提示词。'],
  [254, '搭建智能体、编排工作流，查找配套开发工具。'],
  [255, '从文字生成图片，查找绘画与 3D 建模工具。'],
  [256, '起草文章、润色段落，整理写作素材。'],
  [257, '用自然语言查找资料，追溯回答中的来源。'],
  [260, '生成视频片段，剪辑或处理已有素材。'],
  [302, '翻译文本与文档，查找在线词典和翻译接口。'],
  [258, '浏览模型目录、体验平台与开发资源。'],
  [336, '查找 MCP 服务器、客户端与开发文档。'],
])

type Description =
  | { kind: 'custom'; text: string }
  | { kind: 'groups' | 'examples'; names: string[] }
  | { kind: 'empty' }

export function getSideOverviewCards(
  root: INavProps,
  useChineseDescriptions: boolean,
) {
  return root.nav.map(({ id, title, nav }) => {
    // 直接统计访客目录，与详情页使用同一批站点。
    const count = nav.reduce((total, group) => total + group.nav.length, 0)
    const custom =
      useChineseDescriptions && root.id === 252
        ? aiDescriptions.get(id)
        : undefined
    const groups = new Set<string>()
    const examples = new Set<string>()
    for (const group of nav) {
      if (!group.nav.length) continue
      const name = group.title.trim()
      if (name && name !== title.trim() && groups.size < 3) groups.add(name)
      for (const site of group.nav) {
        if (examples.size >= 2) break
        // 搜索可能在名称上留有高亮标签，总览只显示纯文本。
        const siteName = site.name.replace(/<\/?b>/g, '').trim()
        if (siteName) examples.add(siteName)
      }
    }
    const description: Description = !count
      ? { kind: 'empty' }
      : custom
        ? { kind: 'custom', text: custom }
        : groups.size
          ? { kind: 'groups', names: [...groups] }
          : examples.size
            ? { kind: 'examples', names: [...examples] }
            : { kind: 'empty' }
    return { id, title, count, description }
  })
}
