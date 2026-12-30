import { site } from "@/lib/site";

/** Absolute URL on the site's domain, for canonical links and social cards. */
export const absoluteUrl = (path: string) => new URL(path, site.url).href;

/**
 * A route's `head`: title, description and social card tags, plus og:url and a
 * canonical link when `path` is given.
 */
export function seo({
	title,
	description = site.description,
	path,
}: {
	/** Page title, e.g. `Projects`; the site name is appended. Defaults to the site name alone. */
	title?: string;
	description?: string;
	/** Page path, e.g. `/projects`. */
	path?: string;
} = {}) {
	const fullTitle = title ? `${title} — ${site.name}` : site.name;
	const image = absoluteUrl("/og.jpg");
	const imageAlt = `${site.name}, the name around a photo of Joan talking at the desk`;
	const url = path ? absoluteUrl(path) : undefined;

	return {
		meta: [
			{ title: fullTitle },
			{ name: "description", content: description },
			{ name: "twitter:title", content: fullTitle },
			{ name: "twitter:description", content: description },
			{ name: "twitter:card", content: "summary_large_image" },
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: site.name },
			{ property: "og:title", content: fullTitle },
			{ property: "og:description", content: description },
			...(url ? [{ property: "og:url", content: url }] : []),
			{ name: "twitter:image", content: image },
			{ name: "twitter:image:alt", content: imageAlt },
			{ property: "og:image", content: image },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:alt", content: imageAlt },
		],
		links: url ? [{ rel: "canonical", href: url }] : [],
	};
}
