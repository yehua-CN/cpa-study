import { ref } from 'vue'

export const toast = ref('')
let timer: number | undefined

export function showToast(message: string, ms = 2200) {
  toast.value = message
  if (timer) window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    toast.value = ''
  }, ms)
}
