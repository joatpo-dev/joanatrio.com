import { createFileRoute } from '@tanstack/react-router'
import { Contact } from '~/components/sections/Contact'
import { site } from '~/data/site'
import { canonical, seo } from '~/utils/seo'

export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: seo({ title: `Contact — ${site.name}`, path: '/contact' }),
    links: [canonical('/contact')],
  }),
  component: () => (
    <main>
      <Contact />
    </main>
  ),
})
