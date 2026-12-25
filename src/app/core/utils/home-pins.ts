import { DEFAULT_SORT_INDEX } from '@/core/constants/symbol'
import { isNumber } from './pureUtils'

export const SIDE_PIN_LIMIT = 9999
export const SHORTCUT_PIN_LIMIT = 110
export const MOBILE_DOCK_COUNT = 5
export const MAX_DESKTOP_DOCK_COUNT = 20

export function pinSortIndex(index?: number | string) {
  return isNumber(index) ? Number(index) : DEFAULT_SORT_INDEX
}
