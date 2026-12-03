import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useRef } from "react";
import { Reveal } from "@/components/reveal";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, useGSAP } from "@/lib/motion";
import { seo } from "@/lib/seo";
import { projects } from "@/lib/site";

export const Route = createFileRoute("/projects/$slug")({
	loader: ({ params }) => {
		const index = projects.findIndex((project) => project.slug === params.slug);
		const project = projects[index];
		if (!project) throw notFound();
		return {
			project,
			next: projects[(index + 1) % projects.length] ?? project,
		};
	},
	head: ({ loaderData }) =>
		loaderData
			? seo({
					title: loaderData.project.title,
					description: loaderData.project.summary,
					image: loaderData.project.image,
					path: `/projects/${loaderData.project.slug}`,
				})
			: {},
	component: ProjectPage,
});

function ProjectPage() {
	const { project, next } = Route.useLoaderData();
	const ref = useRef<HTMLDivElement>(null);
	const reduced = useReducedMotion();

	useGSAP(
		() => {
			if (reduced) return;
			gsap.to("img", {
				yPercent: 15,
				ease: "none",
				scrollTrigger: {
					trigger: ref.current,
					start: "top top",
					end: "bottom top",
					scrub: true,
				},
			});
		},
		{ scope: ref, dependencies: [reduced, project.slug], revertOnUpdate: true },
	);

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
						{project.year} — {project.tags.join(" · ")}
					</p>
					<h1 className="mt-3 font-display text-[clamp(4rem,15vw,14rem)] uppercase leading-[0.85]">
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
				className="group block border-ink/10 border-t px-5 py-16 md:px-10"
			>
				<p className="eyebrow">Next project</p>
				<p className="mt-3 font-display text-[clamp(3rem,10vw,9rem)] uppercase leading-[0.9] transition-colors group-hover:text-accent">
					{next.title} →
				</p>
			</Link>
		</main>
	);
}
