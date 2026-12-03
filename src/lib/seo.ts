import { site } from "@/lib/site";

/** Absolute URL on the site's domain, for canonical links, og:url and the sitemap. */
export const absoluteUrl = (path: string) => new URL(path, site.url).href;

/**
 * A route's `head`: title, description and social card tags, plus og:url and a
 * canonical link when `path` is given.
 */
export function seo({
	title,
	description = `${site.role}. ${site.status}.`,
	image,
	path,
}: {
	/** Page title, e.g. `Projects`; the site name is appended. Defaults to the site name alone. */
	title?: string;
	description?: string;
	/** Absolute image URL; social cards ignore relative ones. */
	image?: string;
	/** Page path, e.g. `/projects`. */
	path?: string;
} = {}) {
	const fullTitle = title ? `${title} — ${site.name}` : site.name;
	const url = path ? absoluteUrl(path) : undefined;

	return {
		meta: [
			{ title: fullTitle },
			{ name: "description", content: description },
			{ name: "twitter:title", content: fullTitle },
			{ name: "twitter:description", content: description },
			{
				name: "twitter:card",
				content: image ? "summary_large_image" : "summary",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: site.name },
			{ property: "og:title", content: fullTitle },
			{ property: "og:description", content: description },
			...(url ? [{ property: "og:url", content: url }] : []),
			...(image
				? [
						{ name: "twitter:image", content: image },
						{ property: "og:image", content: image },
					]
				: []),
		],
		links: url ? [{ rel: "canonical", href: url }] : [],
	};
}
