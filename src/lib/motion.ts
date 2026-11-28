import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useSyncExternalStore } from 'react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export { gsap, ScrollTrigger, useGSAP }

// One set of timings for every animation; CSS hovers mirror these in app.css.
export const duration = { hover: 0.6, page: 1.2 }
export const ease = 'expo.out'
// Scroll-linked effects catch up over this many seconds instead of moving rigidly.
export const scrub = 0.4

// Motion follows the visitor's OS "reduce motion" setting, live.
const reduced = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const query = matchMedia(reduced)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function useMotion() {
  return useSyncExternalStore(subscribe, () => !matchMedia(reduced).matches, () => true)
}
