import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).mount('#app')

const secure =
  location.protocol === 'https:' ||
  ['localhost', '127.0.0.1', '::1'].includes(location.hostname)

if ('serviceWorker' in navigator && secure) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
      /* 离线缓存不可用不影响使用 */
    })
  })
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return
    reloaded = true
    location.reload()
  })
}
