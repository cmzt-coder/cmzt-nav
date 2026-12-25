import { Component, Input } from '@angular/core'

// 一级分类由快照中的稳定 ID 标识，重命名时保留原图形。
const categories: Record<number, string> = {
  252: 'ai',
  1: 'tools',
  27: 'curated',
  128: 'learn',
  67: 'web',
  146: 'node',
  184: 'go',
  208: 'fold',
  216: 'pair',
  140: 'safety',
  232: 'personal',
}

const designActions = new Set([
  'add', 'clear', 'collapse', 'copy', 'copy-link', 'delete', 'edit', 'expand',
  'external', 'feedback', 'filter', 'moon', 'more', 'move', 'quick-edit',
  'refresh', 'search', 'settings', 'share', 'stats', 'sun', 'sync', 'top',
])

@Component({
  standalone: true,
  selector: 'cmzt-icon',
  host: { 'aria-hidden': 'true' },
  template:
    '<svg viewBox="0 0 24 24" focusable="false"><use [attr.href]="href" /></svg>',
  styles: [
    `:host {
      display: inline-block;
      width: var(--cmzt-icon-size, 20px);
      height: var(--cmzt-icon-size, 20px);
      flex: none;
      vertical-align: -.13em;
    }
    svg { display: block; width: 100%; height: 100%; }`,
  ],
})
export class CmztIconComponent {
  @Input() name = 'folder'
  @Input() category?: number

  get href() {
    if (this.category != null) {
      const symbol = categories[this.category]
      return symbol ? `brand/index/glyphs.svg#category-${symbol}` : 'brand/cmzt-icons.svg#folder'
    }
    return designActions.has(this.name)
      ? `brand/index/glyphs.svg#${this.name}`
      : `brand/cmzt-icons.svg#${this.name}`
  }
}
