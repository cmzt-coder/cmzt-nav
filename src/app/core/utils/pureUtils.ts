// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav
export function isNumber(v: any): boolean {
  if (v === '' || v == null) {
    return false
  }
  if (isNaN(v)) {
    return false
  }
  return true
}
