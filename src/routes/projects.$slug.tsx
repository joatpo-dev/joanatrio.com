import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useRef } from 'react'
import { Reveal } from '~/components/Reveal'
import { projects, site } from '~/data/site'
import { gsap, useGSAP, useMotion } from '~/lib/motion'
import { canonical, seo } from '~/utils/seo'

export const Route = createFileRoute('/projects/$slug')({
  loader: ({ params }) => {
    const index = projects.findIndex((project) => project.slug === params.slug)
    if (index === -1) throw notFound()
    return { project: projects[index], next: projects[(index + 1) % projects.length] }
  },
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? seo({
          title: `${loaderData.project.title} — ${site.name}`,
          description: loaderData.project.summary,
          image: loaderData.project.image,
          path: `/projects/${params.slug}`,
        })
      : [],
    links: loaderData ? [canonical(`/projects/${params.slug}`)] : [],
  }),
  component: ProjectPage,
})

function ProjectPage() {
  const { project, next } = Route.useLoaderData()
  const ref = useRef<HTMLDivElement>(null)
  const motion = useMotion()

  useGSAP(
    () => {
      if (!motion) return
      gsap.to('img', {
        yPercent: 15,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    },
    { scope: ref, dependencies: [motion, project.slug], revertOnUpdate: true },
  )

  return (
    <main>
      <div ref={ref} className="relative h-[85svh] overflow-hidden">
        <img
          src={project.image}
          alt=""
          className="h-[115%] w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-dusk via-dusk/30 to-dusk/50" />
        <Reveal className="absolute inset-x-0 bottom-0 px-5 pb-12 md:px-10">
          <p className="eyebrow">
            {project.year} — {project.tags.join(' · ')}
          </p>
          <h1 className="mt-3 font-display text-[clamp(4rem,15vw,14rem)] leading-[0.85] uppercase">
            {project.title}
          </h1>
        </Reveal>
      </div>
      <Reveal className="grid gap-10 px-5 py-24 md:grid-cols-[1fr_2fr] md:px-10">
        <p className="eyebrow">About the project</p>
        <div className="max-w-2xl space-y-8">
          <p className="text-2xl leading-snug md:text-3xl">{project.summary}</p>
          <a href={project.url} className="pill">
            Visit project ↗
          </a>
        </div>
      </Reveal>
      <Link
        to="/projects/$slug"
        params={{ slug: next.slug }}
        className="group block border-t border-ink/10 px-5 py-16 md:px-10"
      >
        <p className="eyebrow">Next project</p>
        <p className="mt-3 font-display text-[clamp(3rem,10vw,9rem)] leading-[0.9] uppercase transition-colors duration-600 ease-out group-hover:text-accent">
          {next.title} →
        </p>
      </Link>
    </main>
  )
}
