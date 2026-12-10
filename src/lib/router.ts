import { ref } from 'vue'

export const route = ref(current())

function current(): string {
  const h = location.hash.replace(/^#/, '')
  return h || '/'
}

window.addEventListener('hashchange', () => {
  route.value = current()
})

export function navigate(path: string) {
  if (current() === path) return
  location.hash = path
}

export function back() {
  if (history.length > 1) history.back()
  else navigate('/')
}

export function pathOf(): string {
  return route.value.split('?')[0]
}

export function queryOf(): URLSearchParams {
  const i = route.value.indexOf('?')
  return new URLSearchParams(i >= 0 ? route.value.slice(i + 1) : '')
}
