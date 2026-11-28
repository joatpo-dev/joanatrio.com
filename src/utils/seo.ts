import { site } from '~/data/site'

/** Absolute URL on the site's domain, for canonical links, og:url and the sitemap. */
export const absoluteUrl = (path: string) => new URL(path, site.url).href

export const canonical = (path: string) => ({ rel: 'canonical', href: absoluteUrl(path) })

export const seo = ({
  title,
  description = `${site.role}. ${site.status}.`,
  image,
  path,
}: {
  title: string
  description?: string
  /** Absolute image URL; social cards ignore relative ones. */
  image?: string
  /** Page path, e.g. `/projects`. Sets og:url. */
  path?: string
}) => [
  { title },
  { name: 'description', content: description },
  { name: 'twitter:title', content: title },
  { name: 'twitter:description', content: description },
  { name: 'twitter:card', content: image ? 'summary_large_image' : 'summary' },
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: site.name },
  { property: 'og:title', content: title },
  { property: 'og:description', content: description },
  ...(path ? [{ property: 'og:url', content: absoluteUrl(path) }] : []),
  ...(image
    ? [
        { name: 'twitter:image', content: image },
        { property: 'og:image', content: image },
      ]
    : []),
]
