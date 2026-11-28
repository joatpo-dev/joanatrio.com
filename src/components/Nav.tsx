import { Link, useLocation } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { getLenis } from '~/components/SmoothScroll'
import { site } from '~/data/site'
import {
  ScrollTrigger,
  duration,
  ease,
  gsap,
  useGSAP,
  useMotion,
} from '~/lib/motion'

const pages = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Projects' },
  { to: '/contact', label: 'Contact' },
] as const

export function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = useLocation({ select: (location) => location.pathname })

  useGSAP(() => {
    const trigger = ScrollTrigger.create({
      start: () => window.innerHeight * 0.8,
      onToggle: (self) => setScrolled(self.isActive),
    })
    return () => trigger.kill()
  })

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 md:px-10">
      <Link
        to="/"
        data-logo
        aria-label={`${site.name}, home`}
        className="font-display text-3xl leading-none"
      >
        {site.initials}
      </Link>
      <div className="flex items-center gap-3">
        <Link
          to="/contact"
          tabIndex={scrolled ? undefined : -1}
          className={`pill transition-[opacity,translate,background-color] duration-600 ease-out ${
            scrolled && pathname !== '/contact'
              ? ''
              : 'pointer-events-none translate-y-2 opacity-0'
          }`}
        >
          Contact
        </Link>
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(true)}
          className="grid size-11 place-items-center gap-1.5 rounded-full"
        >
          <span className="flex flex-col gap-1.5">
            <span className="block h-0.5 w-6 bg-ink" />
            <span className="block h-0.5 w-6 bg-ink" />
          </span>
        </button>
      </div>
      <Menu open={open} onClose={() => setOpen(false)} />
    </header>
  )
}

function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const motion = useMotion()

  useGSAP(
    () => {
      const dialog = ref.current!
      const panel = dialog.querySelector('[data-panel]')
      if (open && !dialog.open) {
        dialog.showModal()
        getLenis()?.stop()
        if (!motion) return
        gsap
          .timeline()
          .fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: duration.page, ease })
          .from(
            '[data-menu-link]',
            { yPercent: 100, opacity: 0, duration: duration.page, ease, stagger: 0.05 },
            0.15,
          )
      } else if (!open && dialog.open) {
        const close = () => {
          dialog.close()
          getLenis()?.start()
        }
        if (!motion) return close()
        gsap.to(panel, {
          xPercent: 100,
          duration: duration.hover,
          ease: 'expo.in',
          onComplete: close,
        })
      }
    },
    { scope: ref, dependencies: [open] },
  )

  return (
    <dialog
      ref={ref}
      id="menu"
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="fixed inset-0 m-0 h-svh max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-dusk/50 backdrop:backdrop-blur-md"
    >
      <div
        data-panel
        className="ml-auto flex h-full w-full flex-col border-l border-ink/10 bg-dusk px-8 py-6 md:w-[min(32rem,45vw)] md:px-12"
      >
        <div className="flex items-center justify-between">
          <span className="eyebrow">{site.name}</span>
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full border border-accent/60 text-xl transition-colors duration-600 ease-out hover:bg-accent hover:text-dusk"
          >
            ×
          </button>
        </div>
        <nav className="mt-16 flex flex-col">
          {pages.map((page) => (
            <span key={page.to} className="overflow-hidden">
              <Link
                to={page.to}
                onClick={onClose}
                data-menu-link
                activeOptions={{ exact: true }}
                activeProps={{ className: 'text-accent' }}
                className="block font-display text-[clamp(3rem,8vw,5.5rem)] leading-[1.05] uppercase transition-colors duration-600 ease-out hover:text-accent"
              >
                {page.label}
              </Link>
            </span>
          ))}
        </nav>
        <div className="mt-auto text-sm">
          <ul className="flex flex-col gap-1.5">
            {site.links.map((link) => (
              <li key={link.label}>
                <a href={link.href} className="link text-muted hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  )
}
