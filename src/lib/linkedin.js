const LINKEDIN_CONVERSION_ID = 33271737

/** Fire LinkedIn Insight conversion (safe if tag not loaded yet). */
export function trackLinkedInConversion(conversionId = LINKEDIN_CONVERSION_ID) {
  if (typeof window === 'undefined') return
  if (typeof window.lintrk === 'function') {
    window.lintrk('track', { conversion_id: conversionId })
  }
}
