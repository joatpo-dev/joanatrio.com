import { useRef } from 'react'
import { duration, ease, gsap, useGSAP, useMotion } from '~/lib/motion'

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const motion = useMotion()

  useGSAP(
    () => {
      if (!motion) return
      gsap.from(ref.current!.children, {
        y: 48,
        opacity: 0,
        duration: duration.page,
        ease,
        stagger: 0.08,
        scrollTrigger: { trigger: ref.current, start: 'top 85%', once: true },
      })
    },
    { scope: ref, dependencies: [motion], revertOnUpdate: true },
  )

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
