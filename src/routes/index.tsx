import { createFileRoute } from '@tanstack/react-router'
import { Contact } from '~/components/sections/Contact'
import { ProjectScenes } from '~/components/sections/ProjectScenes'
import { projects, site } from '~/data/site'
import { canonical, seo } from '~/utils/seo'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: seo({ title: site.name, path: '/', image: projects[0].image }),
    links: [canonical('/')],
  }),
  component: Home,
})

function Home() {
  return (
    <main>
      <ProjectScenes />
      <Contact className="-mt-[100svh] rounded-t-[28px]" />
    </main>
  )
}
