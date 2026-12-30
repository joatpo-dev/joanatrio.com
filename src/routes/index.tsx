import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { absoluteUrl, seo } from "@/lib/seo";
import { networks, site } from "@/lib/site";
import { useCheckpoints } from "./-index.checkpoints";
import { Film } from "./-index.film";
import { Loader } from "./-index.loader";
import { useMusic } from "./-index.music";
import { Nav } from "./-index.nav";
import { useResize } from "./-index.resize";
import { Story } from "./-index.story";

export const Route = createFileRoute("/")({
	head: () => {
		const home = absoluteUrl("/");
		// Who the site is about, for search engines. Only what the page also says.
		const structuredData = {
			"@context": "https://schema.org",
			"@graph": [
				{
					"@type": "WebSite",
					"@id": `${home}#website`,
					url: home,
					name: site.name,
					alternateName: new URL(home).host,
				},
				{
					"@type": "ProfilePage",
					"@id": `${home}#page`,
					url: home,
					name: site.name,
					isPartOf: { "@id": `${home}#website` },
					mainEntity: {
						"@type": "Person",
						"@id": `${home}#joan`,
						name: site.name,
						alternateName: networks.map(({ handle }) => handle),
						url: home,
						description: site.description,
						image: absoluteUrl("/og.jpg"),
						jobTitle: site.job,
						worksFor: { "@type": "Organization", name: site.employer },
						address: {
							"@type": "PostalAddress",
							addressLocality: site.city,
						},
						brand: { "@type": "Brand", ...site.app },
						sameAs: networks.map(({ url }) => url),
					},
				},
			],
		};
		return {
			...seo({ path: "/" }),
			scripts: [
				{
					type: "application/ld+json",
					children: JSON.stringify(structuredData),
				},
			],
		};
	},
	component: Home,
});

function Home() {
	const [loading, setLoading] = useState(true);
	useCheckpoints();
	useResize();
	useMusic();
	useEffect(() => {
		// The scrollbar is back, which changes the width the sections measured.
		if (!loading) ScrollTrigger.refresh();
	}, [loading]);

	return (
		<>
			<div role="status" data-nosnippet className="sr-only">
				{loading ? "Loading" : "Loaded"}
			</div>
			{loading && <Loader onDone={() => setLoading(false)} />}
			<div inert={loading}>
				<Nav />
				<main>
					<Film />
					<Story />
				</main>
			</div>
		</>
	);
}
