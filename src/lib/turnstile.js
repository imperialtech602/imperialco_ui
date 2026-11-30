const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let loadPromise = null

export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''

export function loadTurnstile() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Turnstile requires a browser'))
  }
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-turnstile]')
    if (existing && window.turnstile) {
      resolve(window.turnstile)
      return
    }

    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.defer = true
    script.dataset.turnstile = 'true'
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile)
      else reject(new Error('Turnstile failed to initialize'))
    }
    script.onerror = () => {
      loadPromise = null
      reject(new Error('Failed to load Turnstile'))
    }
    document.head.appendChild(script)
  })

  return loadPromise
}

export function resetTurnstile(widgetId) {
  if (typeof window === 'undefined' || !window.turnstile) return
  if (widgetId == null) return
  try {
    window.turnstile.reset(widgetId)
  } catch {
    // widget may already be gone
  }
}

export function removeTurnstile(widgetId) {
  if (typeof window === 'undefined' || !window.turnstile) return
  if (widgetId == null) return
  try {
    window.turnstile.remove(widgetId)
  } catch {
    // ignore
  }
}
