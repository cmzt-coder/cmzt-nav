import type { VisitorSite } from '@/core/store'

async function start() {
  if (/^\/admin(?:\/|$)/.test(location.pathname)) {
    const { bootstrapAdmin } = await import('@/features/admin/bootstrap')
    return bootstrapAdmin()
  }
  const response = await fetch('/api/public/site', {
    cache: 'no-store',
    credentials: 'omit',
    headers: { 'ngsw-bypass': 'true' },
  })
  if (!response.ok) throw new Error('公开目录加载失败')
  const { applyVisitorSite } = await import('@/core/store')
  applyVisitorSite((await response.json()) as VisitorSite)
  return import('./main')
}

start().catch((error) => {
  console.error(error)
  const root = document.querySelector('app-xiejiahe')
  if (root) root.textContent = '页面加载失败，请检查本地服务后刷新重试。'
})
