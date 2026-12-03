import { createFileRoute } from "@tanstack/react-router";
import { absoluteUrl } from "@/lib/seo";
import { pages, projects } from "@/lib/site";

const paths = [
	...pages.map((page) => page.to),
	...projects.map((project) => `/projects/${project.slug}`),
];

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: () =>
				new Response(
					`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${absoluteUrl(path)}</loc></url>`).join("\n")}
</urlset>
`,
					{ headers: { "Content-Type": "application/xml" } },
				),
		},
	},
});
