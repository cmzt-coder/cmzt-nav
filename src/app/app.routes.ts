import { Routes } from '@angular/router'
import SideComponent from '@/themes/side/index.component'
import ShortcutComponent from '@/themes/shortcut/index.component'
import { getDefaultTheme } from '@/core/utils'

export const routes: Routes = [
  {
    path: 'side',
    component: SideComponent,
    data: {},
  },
  {
    path: 'shortcut',
    component: ShortcutComponent,
    data: {},
  },
]

const defaultTheme = getDefaultTheme().toLowerCase()
const fallback = routes.find((route) => route.path === defaultTheme) ?? routes[0]
routes.push({ path: '**', component: fallback.component })
