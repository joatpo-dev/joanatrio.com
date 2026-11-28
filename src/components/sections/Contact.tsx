import { Reveal } from '~/components/Reveal'
import { site } from '~/data/site'

export function Contact({ className = '' }: { className?: string }) {
  return (
    <section
      id="contact"
      className={`relative flex min-h-svh flex-col justify-between bg-dusk px-5 pt-32 pb-8 md:px-10 ${className}`}
    >
      <Reveal>
        <p className="eyebrow">Contact</p>
        <h2 className="mt-4 font-display text-[clamp(4rem,14vw,13rem)] leading-[0.85] uppercase">
          Let's talk
        </h2>
        <a
          href={`mailto:${site.email}`}
          className="link mt-8 inline-block text-2xl md:text-4xl"
        >
          {site.email}
        </a>
      </Reveal>
      <footer className="mt-24 flex flex-col gap-4 border-t border-ink/10 pt-6 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <ul className="flex gap-6">
          {site.links.map((link) => (
            <li key={link.label}>
              <a href={link.href} className="link hover:text-ink">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
      </footer>
    </section>
  )
}
