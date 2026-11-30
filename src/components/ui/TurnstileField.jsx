import { useEffect, useRef } from 'react'
import {
  TURNSTILE_SITE_KEY,
  loadTurnstile,
  removeTurnstile,
  resetTurnstile,
} from '@/lib/turnstile'

/**
 * Cloudflare Turnstile widget. Exposes reset() via onReady({ reset }).
 */
export default function TurnstileField({
  onToken,
  onExpire,
  onError,
  onReady,
  className = '',
}) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const callbacksRef = useRef({ onToken, onExpire, onError, onReady })

  useEffect(() => {
    callbacksRef.current = { onToken, onExpire, onError, onReady }
  }, [onToken, onExpire, onError, onReady])

  useEffect(() => {
    let cancelled = false

    async function mount() {
      if (!TURNSTILE_SITE_KEY) {
        callbacksRef.current.onError?.('Turnstile is not configured')
        return
      }

      try {
        const turnstile = await loadTurnstile()
        if (cancelled || !containerRef.current) return

        // Avoid double-render if Strict Mode remounts quickly
        if (widgetIdRef.current != null) {
          removeTurnstile(widgetIdRef.current)
          widgetIdRef.current = null
        }

        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: 'light',
          size: 'normal',
          // Always show the widget (Managed mode can otherwise stay invisible)
          appearance: 'always',
          callback: (token) => callbacksRef.current.onToken?.(token),
          'expired-callback': () => {
            callbacksRef.current.onToken?.('')
            callbacksRef.current.onExpire?.()
          },
          'error-callback': () => {
            callbacksRef.current.onToken?.('')
            callbacksRef.current.onError?.('Security check failed. Please try again.')
          },
        })

        callbacksRef.current.onReady?.({
          reset: () => {
            resetTurnstile(widgetIdRef.current)
            callbacksRef.current.onToken?.('')
          },
        })
      } catch (error) {
        if (!cancelled) {
          callbacksRef.current.onError?.(
            error.message || 'Unable to load security check',
          )
        }
      }
    }

    // Wait a frame so the container ref is attached after paint
    const raf = window.requestAnimationFrame(() => {
      mount()
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
      removeTurnstile(widgetIdRef.current)
      widgetIdRef.current = null
    }
  }, [])

  if (!TURNSTILE_SITE_KEY) {
    return (
      <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
        Security check is not configured. Set VITE_TURNSTILE_SITE_KEY.
      </p>
    )
  }

  return <div ref={containerRef} className={className} />
}
