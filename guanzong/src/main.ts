import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
import { flushState } from './lib/store'

createApp(App).mount('#app')

window.addEventListener('pagehide', flushState)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushState()
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
