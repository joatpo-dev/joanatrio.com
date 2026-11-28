import { createFileRoute } from '@tanstack/react-router'
import { Contact } from '~/components/sections/Contact'
import { ProjectScenes } from '~/components/sections/ProjectScenes'

export const Route = createFileRoute('/')({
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
