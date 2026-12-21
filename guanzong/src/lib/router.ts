import { ref } from 'vue'

export interface RouteInfo {
  path: string
  query: URLSearchParams
  fullPath: string
}

function parse(): RouteInfo {
  const raw = location.hash.replace(/^#/, '') || '/'
  const qIndex = raw.indexOf('?')
  const path = (qIndex >= 0 ? raw.slice(0, qIndex) : raw) || '/'
  const query = new URLSearchParams(qIndex >= 0 ? raw.slice(qIndex + 1) : '')
  return { path, query, fullPath: raw }
}

export const route = ref<RouteInfo>(parse())

window.addEventListener('hashchange', () => {
  route.value = parse()
})

let navCount = 0

export function navigate(path: string) {
  const next = '#' + path
  if (location.hash === next) {
    route.value = parse()
    return
  }
  navCount += 1
  location.hash = path
}

/** 子页面返回：优先回到浏览器上一页；若本页是直接打开的，则回退到指定入口 */
export function backTo(fallback: string) {
  if (navCount > 0) {
    navCount -= 1
    history.back()
  } else {
    navigate(fallback)
  }
}

export function resetNavCount() {
  navCount = 0
}
