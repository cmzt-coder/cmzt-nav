import { NgTemplateOutlet } from '@angular/common'
import { Component, computed, inject, OnInit, signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { FormsModule } from '@angular/forms'
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router'
import { NzButtonModule } from 'ng-zorro-antd/button'
import { NzDrawerModule } from 'ng-zorro-antd/drawer'
import { NzFormModule } from 'ng-zorro-antd/form'
import { NzInputModule } from 'ng-zorro-antd/input'
import { NzTableModule } from 'ng-zorro-antd/table'
import { NzTagModule } from 'ng-zorro-antd/tag'
import { NzTreeModule, type NzTreeNodeOptions } from 'ng-zorro-antd/tree'
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal'
import {
  TopType,
  type ISettings,
  type ISearchProps,
  type IWebTag,
} from '@/core/types'
import {
  MAX_DESKTOP_DOCK_COUNT,
  MOBILE_DOCK_COUNT,
  pinSortIndex,
  SHORTCUT_PIN_LIMIT,
  SIDE_PIN_LIMIT,
} from '@/core/utils/home-pins'

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'

interface Entry {
  id: number
  title?: string
  nav?: Entry[]
  name?: string
  desc?: string
  url?: string
  icon?: string
  tags?: IWebTag[]
  ownVisible?: boolean
  top?: boolean
  topTypes?: number[]
  index?: number | string
}

interface State {
  version: number
  directory: Entry[]
  settings: ISettings
  search: ISearchProps
  tags: { id: number | string; name: string }[]
  path?: number[]
}

interface Row {
  entry: Entry
  path: number[]
  label: string
  inherited: boolean
  siblings: number
}

interface Editor {
  action: 'create' | 'edit' | 'move'
  kind: 'category' | 'website'
  row?: Row
  parent: string
  fields: {
    name: string
    url: string
    desc: string
    icon: string
    hidden: boolean
    tags: IWebTag[]
  }
}

const key = (path: number[]) => path.join('.')
const fromKey = (value: string) => (value ? value.split('.').map(Number) : [])
const pinnedIn = ({ entry }: Row, theme: TopType) =>
  !!entry.top && !!entry.topTypes?.includes(theme)
const byPinOrder = (a: Row, b: Row) =>
  pinSortIndex(a.entry.index) - pinSortIndex(b.entry.index)

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

interface AiConfig {
  enabled: boolean
  model: string
  keyConfigured: boolean
}

async function api<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, {
    cache: 'no-store',
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'ngsw-bypass': 'true',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok)
    throw new ApiError(response.status, data.error || '后台请求失败。')
  return data as T
}

@Component({
  selector: 'cmzt-admin',
  imports: [
    CmztIconComponent,
    NgTemplateOutlet,
    FormsModule,
    RouterLink,
    RouterLinkActive,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzTableModule,
    NzTagModule,
    NzTreeModule,
    NzModalModule,
  ],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent implements OnInit {
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly modal = inject(NzModalService)
  readonly state = signal<State | null>(null)
  readonly selection = signal<number[]>([])
  readonly filter = signal('')
  readonly pinFilter = signal('')
  readonly mobileDockCount = MOBILE_DOCK_COUNT
  readonly maxDesktopDockCount = MAX_DESKTOP_DOCK_COUNT
  readonly pinnedIn = pinnedIn
  readonly pinThemes = TopType
  dockCount: number | null = null
  pinDraft: {
    row: Row
    side: boolean
    shortcut: boolean
    index: number | null
  } | null = null
  readonly key = key
  readonly themes = ['Side', 'Shortcut'] as const
  readonly rows = computed(() => {
    const result: Row[] = []
    function visit(
      items: Entry[],
      path: number[],
      names: string[],
      inherited: boolean,
    ) {
      items.forEach((entry, index) => {
        const nextPath = [...path, index]
        const nextNames = [...names, entry.title ?? entry.name ?? '']
        result.push({
          entry,
          path: nextPath,
          label: nextNames.join(' / '),
          inherited,
          siblings: items.length,
        })
        if (entry.nav)
          visit(entry.nav, nextPath, nextNames, inherited || !!entry.ownVisible)
      })
    }
    visit(this.state()?.directory ?? [], [], [], false)
    return result
  })
  readonly categories = computed(() =>
    this.rows().filter(({ entry }) => entry.nav),
  )
  readonly pinRows = computed(() => {
    const query = this.pinFilter().trim().toLowerCase()
    return this.rows()
      .filter(
        (row) =>
          !row.entry.nav &&
          (query
            ? [row.label, row.entry.url].some((value) =>
                value?.toLowerCase().includes(query),
              )
            : pinnedIn(row, TopType.Side) || pinnedIn(row, TopType.Shortcut)),
      )
      .sort(byPinOrder)
  })
  readonly pinPositions = computed(() => {
    const visible = this.rows().filter(
      (row) => !row.entry.nav && !row.inherited && !row.entry.ownVisible,
    )
    const positions = (theme: TopType, max: number) =>
      new Map(
        visible
          .filter((row) => pinnedIn(row, theme))
          .slice(0, max + 1)
          .sort(byPinOrder)
          .map((row, index) => [row, index + 1]),
      )
    return {
      side: positions(TopType.Side, SIDE_PIN_LIMIT),
      shortcut: positions(TopType.Shortcut, SHORTCUT_PIN_LIMIT),
    }
  })
  readonly selected = computed(() =>
    this.categories().find((row) => key(row.path) === key(this.selection())),
  )
  readonly websites = computed(() => {
    const query = this.filter().trim().toLowerCase()
    return this.rows().filter(
      (row) =>
        !row.entry.nav &&
        (query
          ? [row.label, row.entry.url, row.entry.desc].some((value) =>
              value?.toLowerCase().includes(query),
            )
          : key(row.path.slice(0, -1)) === key(this.selection())),
    )
  })
  readonly tree = computed<NzTreeNodeOptions[]>(() => {
    function options(
      items: Entry[],
      path: number[],
      inherited: boolean,
    ): NzTreeNodeOptions[] {
      return items.flatMap((item, index) => {
        if (!item.nav) return []
        const position = [...path, index]
        const hidden = !!item.ownVisible || inherited
        const children = options(item.nav, position, hidden)
        return [
          {
            key: key(position),
            title: `${item.title}${hidden ? '（隐藏）' : ''}`,
            children,
            isLeaf: !children.length,
          },
        ]
      })
    }
    return options(this.state()?.directory ?? [], [], false)
  })
  readonly modules = [
    {
      path: 'directory',
      title: '目录管理',
      icon: 'folder',
      description: '编辑分类树和网站，管理访客可见范围。',
    },
    {
      path: 'pins',
      title: '首页置顶',
      icon: 'top',
      description: '管理两个主题的置顶网站、展示顺序和 Dock 位置。',
    },
    {
      path: 'settings',
      title: '站点设置',
      icon: 'settings',
      description: '管理站点外观、默认主题和搜索引擎。',
    },
    {
      path: 'ai',
      title: 'AI 模型',
      icon: 'neural',
      description: '管理前台 AI 找站使用的 DeepSeek 配置。',
    },
  ] as const
  readonly shortcutPreview = computed(() => [
    ...this.pinPositions().shortcut.keys(),
  ])
  menuOpen = false
  categoryOpen = false
  actionRow: Row | null = null
  previewDevice: 'desktop' | 'mobile' = 'desktop'

  get currentModule() {
    return (
      this.modules.find(({ path }) => path === this.page) ?? this.modules[0]
    )
  }

  get previewDockCount() {
    return this.previewDevice === 'mobile'
      ? this.mobileDockCount
      : (this.state()?.settings.shortcutDockCount ?? 0)
  }

  expanded: string[] = []
  tablePage = 1
  pinTablePage = 1
  page = 'directory'
  aiForm?: AiConfig & { apiKey: string }
  aiClearConfirm = false
  private aiReadVersion = 0
  pending = false
  loading = true
  error = ''
  notice = ''
  password = ''
  editor: Editor | null = null
  newTag = ''
  conflict = false
  settingsForm?: Pick<
    ISettings,
    'title' | 'theme' | 'appTheme' | 'openSearch'
  > & {
    engines: { index: number; name: string; blocked: boolean }[]
  }

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const page = params.get('page')
      this.page =
        page === 'settings' ||
        page === 'pins' ||
        page === 'login' ||
        page === 'ai'
          ? page
          : 'directory'
      this.menuOpen = false
      this.categoryOpen = false
      this.actionRow = null
      this.editor = null
      this.pinDraft = null
      this.notice = ''
      this.aiReadVersion++
      this.aiForm = undefined
      this.aiClearConfirm = false
      if (this.page === 'ai' && this.state()) void this.loadAi()
    })
  }

  ngOnInit() {
    void this.reload()
  }

  async reload() {
    this.loading = true
    this.error = ''
    try {
      this.install(await api<State>('state'), this.selection())
      this.editor = null
      if (this.page === 'login') this.afterLogin()
      if (this.page === 'ai') await this.loadAi()
    } catch (error) {
      this.handleError(error)
    } finally {
      this.loading = false
    }
  }

  private async loadAi() {
    const version = ++this.aiReadVersion
    this.aiForm = undefined
    this.aiClearConfirm = false
    try {
      const config = await api<AiConfig>('ai')
      if (version === this.aiReadVersion)
        this.aiForm = { ...config, apiKey: '' }
    } catch (error) {
      if (version === this.aiReadVersion) this.handleError(error)
    }
  }

  async updateAi(action: 'save' | 'test' | 'clear') {
    const form = this.aiForm
    if (!form || this.pending || this.loading) return
    if (action === 'clear' && !this.aiClearConfirm) return
    this.pending = true
    this.error = ''
    this.notice = ''
    const version = this.aiReadVersion
    try {
      if (action === 'test') {
        await api('ai/test', { model: form.model, apiKey: form.apiKey })
        if (version === this.aiReadVersion) {
          this.notice =
            '凭据可用，且模型 ID 存在。未保存配置，也未测试生成回答。'
        }
      } else {
        const config = await api<AiConfig>(
          'ai',
          action === 'clear'
            ? { clearKey: true }
            : { model: form.model, enabled: form.enabled, apiKey: form.apiKey },
        )
        if (version === this.aiReadVersion) {
          this.aiForm = { ...config, apiKey: '' }
          this.aiClearConfirm = false
          this.notice =
            action === 'clear'
              ? 'API Key 已清除，AI 已停用。'
              : '已保存。新请求立即使用这份配置；刷新前台可更新入口显示。'
        }
      }
    } catch (error) {
      if (version === this.aiReadVersion) this.handleError(error)
    } finally {
      this.pending = false
    }
  }

  private install(state: State, selected: number[]) {
    this.state.set(state)
    this.conflict = false
    this.dockCount = state.settings.shortcutDockCount
    this.pinDraft = null
    this.resetSettings()
    const categories = this.categories()
    if (categories.some((row) => key(row.path) === key(selected))) {
      this.select(selected, false)
    } else {
      this.select(
        categories.find((row) => row.path.length === 3)?.path ??
          categories[0]?.path ??
          [],
      )
    }
  }

  private handleError(error: unknown) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      this.page !== 'login'
    ) {
      this.state.set(null)
      this.editor = null
      this.pinDraft = null
      void this.router.navigate(['/admin/login'], {
        queryParams: { next: this.page },
        replaceUrl: true,
      })
      return
    }
    if (error instanceof ApiError && error.status === 401 && this.loading)
      return
    this.conflict = error instanceof ApiError && error.status === 409
    this.error =
      error instanceof ApiError ? error.message : '连接本地服务失败，请重试。'
  }

  private afterLogin() {
    const next = this.route.snapshot.queryParamMap.get('next')
    const page =
      next === 'settings' || next === 'pins' || next === 'ai'
        ? next
        : 'directory'
    void this.router.navigate(['/admin', page], { replaceUrl: true })
  }

  async login() {
    if (this.pending || !this.password) return
    this.pending = true
    this.error = ''
    try {
      await api('login', { password: this.password })
      this.install(await api<State>('state'), [])
      this.afterLogin()
    } catch (error) {
      this.handleError(error)
    } finally {
      this.password = ''
      this.pending = false
    }
  }

  async logout() {
    if (this.pending) return
    this.pending = true
    this.error = ''
    try {
      await api('logout', {})
      this.state.set(null)
      this.settingsForm = undefined
      await this.router.navigate(['/admin/login'], { replaceUrl: true })
    } catch (error) {
      this.handleError(error)
    } finally {
      this.pending = false
    }
  }

  select(path: number[], resetPage = true) {
    this.selection.set(path)
    this.expanded = [
      ...new Set([
        ...this.expanded,
        ...path.map((_, index) => key(path.slice(0, index + 1))),
      ]),
    ]
    if (resetPage) this.tablePage = 1
  }

  siteInitial(name?: string) {
    return Array.from(name?.replace(/^[\s\p{Cf}]+/u, '') || '·')[0]
  }

  selectKey(value: string) {
    this.categoryOpen = false
    this.filter.set('')
    this.select(fromKey(value))
  }

  setFilter(value: string) {
    this.filter.set(value)
    this.tablePage = 1
  }

  start(
    action: Editor['action'],
    kind: Editor['kind'],
    parent: number[],
    row?: Row,
  ) {
    this.categoryOpen = false
    this.error = ''
    this.notice = ''
    this.newTag = ''
    const entry = row?.entry
    this.editor = {
      action,
      kind,
      row,
      parent: key(parent),
      fields: {
        name: entry?.title ?? entry?.name ?? '',
        url: entry?.url ?? '',
        desc: entry?.desc ?? '',
        icon: entry?.icon ?? '',
        hidden: !!entry?.ownVisible,
        tags: structuredClone(entry?.tags ?? []),
      },
    }
  }

  moveTargets(editor: Editor) {
    const source = editor.row?.path ?? []
    const parent = key(source.slice(0, -1))
    const descendants = this.rows().filter(({ path }) =>
      source.every((part, index) => part === path[index]),
    )
    const height = descendants.reduce(
      (max, { path }) => Math.max(max, path.length - source.length + 1),
      1,
    )
    const leaves = descendants.some(({ entry }) => !entry.nav)
    const options = [
      { label: '根目录', path: [] as number[] },
      ...this.categories(),
    ]
    return options.filter(({ path }) => {
      if (
        key(path) === parent ||
        source.every((part, index) => part === path[index])
      )
        return false
      return leaves ? path.length + height === 4 : path.length + height <= 3
    })
  }

  tagName(id: IWebTag['id']) {
    return (
      this.state()?.tags.find((tag) => String(tag.id) === String(id))?.name ??
      String(id)
    )
  }

  addTag(editor: Editor) {
    const tag = this.state()?.tags.find(({ id }) => String(id) === this.newTag)
    if (
      tag &&
      !editor.fields.tags.some(({ id }) => String(id) === this.newTag)
    ) {
      editor.fields.tags.push({ id: tag.id, url: '' })
    }
    this.newTag = ''
  }

  private async save(
    section: 'directory' | 'settings' | 'pins',
    change: object,
    selectResult: (state: State) => number[],
  ) {
    const state = this.state()
    if (!state || this.pending || this.conflict) return
    this.pending = true
    this.error = ''
    this.notice = ''
    try {
      const updated = await api<State>(section, {
        ...change,
        version: state.version,
      })
      this.install(updated, selectResult(updated))
      this.editor = null
      this.notice = '已保存，访客刷新后即可看到更新。'
    } catch (error) {
      this.handleError(error)
    } finally {
      this.pending = false
    }
  }

  saveEditor(editor: Editor) {
    const parent = fromKey(editor.parent)
    if (
      editor.action === 'move' &&
      !this.moveTargets(editor).some(
        (target) => key(target.path) === editor.parent,
      )
    )
      return
    const website = editor.kind === 'website'
    const selection = this.selection()
    return this.save(
      'directory',
      {
        action: editor.action,
        kind: editor.kind,
        parent,
        path: editor.row?.path,
        fields: editor.fields,
      },
      ({ path = [] }) =>
        website
          ? editor.action === 'edit'
            ? selection
            : path.slice(0, -1)
          : path,
    )
  }

  runEntryAction(row: Row, action: 'move' | 'up' | 'down' | 'delete') {
    this.actionRow = null
    if (this.pending || this.conflict) return
    if (action === 'move') {
      this.start(
        'move',
        row.entry.nav ? 'category' : 'website',
        row.path.slice(0, -1),
        row,
      )
    } else if (action === 'delete') {
      this.remove(row)
    } else {
      const index = row.path.at(-1)
      if (action === 'up' && index !== 0) void this.reorder(row, -1)
      if (action === 'down' && index !== row.siblings - 1)
        void this.reorder(row, 1)
    }
  }

  reorder(row: Row, delta: number) {
    const parent = row.path.slice(0, -1)
    const position = row.path.at(-1)! + delta
    return this.save(
      'directory',
      { action: 'move', parent, path: row.path, position },
      ({ path }) => (row.entry.nav ? (path ?? parent) : this.selection()),
    )
  }

  remove(row: Row) {
    const descendants = row.entry.nav
      ? this.rows().filter(
          ({ path }) =>
            path.length > row.path.length &&
            row.path.every((part, index) => part === path[index]),
        )
      : []
    const categoryCount = descendants.filter(({ entry }) => entry.nav).length
    this.modal.confirm({
      nzTitle: '确认删除？',
      nzContent: row.entry.nav
        ? `将删除「${row.entry.title}」和其中的 ${categoryCount} 个子分类、${descendants.length - categoryCount} 个网站。`
        : `将删除「${row.entry.name}」。`,
      nzOkText: '删除',
      nzOkDanger: true,
      nzCancelText: '取消',
      nzOnOk: () =>
        this.save(
          'directory',
          { action: 'delete', path: row.path },
          ({ path }) => (row.entry.nav ? (path ?? []) : this.selection()),
        ),
    })
  }

  changeEnginePosition(index: number, delta: number) {
    const engines = this.settingsForm?.engines
    const target = index + delta
    if (!engines || target < 0 || target >= engines.length) return
    ;[engines[index], engines[target]] = [engines[target], engines[index]]
  }

  private savedSettingsForm() {
    const state = this.state()
    if (!state) return undefined
    const { title, theme, appTheme, openSearch } = state.settings
    return {
      title,
      theme,
      appTheme,
      openSearch,
      engines: state.search.list.map(({ name, blocked }, index) => ({
        name,
        blocked,
        index,
      })),
    }
  }

  resetSettings() {
    this.settingsForm = this.savedSettingsForm()
  }

  get settingsDirty() {
    return (
      JSON.stringify(this.settingsForm) !==
      JSON.stringify(this.savedSettingsForm())
    )
  }

  saveSettings() {
    if (this.settingsForm)
      void this.save('settings', this.settingsForm, () => this.selection())
  }

  editPin(row: Row) {
    const index = row.entry.index
    this.pinDraft = {
      row,
      side: pinnedIn(row, TopType.Side),
      shortcut: pinnedIn(row, TopType.Shortcut),
      index: index == null || index === '' ? null : Number(index),
    }
  }

  savePin() {
    if (!this.pinDraft || !this.validPinIndex()) return
    const { row, side, shortcut, index } = this.pinDraft
    void this.save(
      'pins',
      { action: 'website', path: row.path, side, shortcut, index },
      () => this.selection(),
    )
  }

  validPinIndex() {
    const index = this.pinDraft?.index
    return index === null || Number.isSafeInteger(index)
  }

  validDockCount() {
    const count = this.dockCount
    return (
      count !== null &&
      Number.isSafeInteger(count) &&
      count >= 0 &&
      count <= this.maxDesktopDockCount
    )
  }

  saveDockCount() {
    if (!this.validDockCount()) return
    void this.save('pins', { action: 'dock', count: this.dockCount }, () =>
      this.selection(),
    )
  }
}
