import Lenis from 'lenis'
import { useLayoutEffect } from 'react'
import { ScrollTrigger, gsap, useMotion } from '~/lib/motion'

let lenis: Lenis | null = null

/** The active Lenis instance, or null while motion is off. */
export const getLenis = () => lenis

export function SmoothScroll() {
  const motion = useMotion()

  // Layout effect so Lenis exists before the loader's first frame asks for it.
  useLayoutEffect(() => {
    if (!motion) return
    // Slower than Lenis' defaults (1 and 0.1): less distance per wheel tick, longer glide.
    const instance = new Lenis({ autoRaf: false, wheelMultiplier: 0.8, lerp: 0.08 })
    const tick = (time: number) => instance.raf(time * 1000)
    instance.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    lenis = instance
    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      lenis = null
    }
  }, [motion])

  return null
}
