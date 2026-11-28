import { Link, createFileRoute } from '@tanstack/react-router'
import { Reveal } from '~/components/Reveal'
import { projects, site } from '~/data/site'
import { canonical, seo } from '~/utils/seo'

export const Route = createFileRoute('/projects/')({
  head: () => ({
    meta: seo({ title: `Projects — ${site.name}`, path: '/projects' }),
    links: [canonical('/projects')],
  }),
  component: Projects,
})

function Projects() {
  return (
    <main className="px-5 pt-32 pb-24 md:px-10">
      <Reveal>
        <p className="eyebrow">Selected work</p>
        <h1 className="mt-4 font-display text-[clamp(4rem,14vw,13rem)] leading-[0.85] uppercase">
          Projects
        </h1>
      </Reveal>
      <Reveal className="mt-16 grid gap-x-6 gap-y-14 md:grid-cols-2">
        {projects.map((project) => (
          <Link
            key={project.slug}
            to="/projects/$slug"
            params={{ slug: project.slug }}
            className="zoom group block"
          >
            <div className="aspect-4/3 overflow-hidden rounded-2xl">
              <img
                src={project.image}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <h2 className="font-display text-4xl uppercase transition-colors duration-600 ease-out group-hover:text-accent">
                {project.title}
              </h2>
              <span className="text-sm text-muted">{project.year}</span>
            </div>
            <p className="mt-1 text-ink/70">{project.summary}</p>
          </Link>
        ))}
      </Reveal>
    </main>
  )
}
