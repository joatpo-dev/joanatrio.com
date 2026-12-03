import { createFileRoute, Link } from "@tanstack/react-router";
import { Reveal } from "@/components/reveal";
import { seo } from "@/lib/seo";
import { projects } from "@/lib/site";

export const Route = createFileRoute("/projects/")({
	head: () => seo({ title: "Projects", path: "/projects" }),
	component: Projects,
});

function Projects() {
	return (
		<main className="px-5 pt-32 pb-24 md:px-10">
			<Reveal>
				<p className="eyebrow">Selected work</p>
				<h1 className="mt-4 font-display text-display uppercase">Projects</h1>
			</Reveal>
			<Reveal className="mt-16 grid gap-x-6 gap-y-14 md:grid-cols-2">
				{projects.map((project) => (
					<Link
						key={project.slug}
						to="/projects/$slug"
						params={{ slug: project.slug }}
						className="zoom group block"
					>
						<div className="aspect-4/3 overflow-hidden rounded-2xl">
							<img
								src={project.image}
								alt=""
								loading="lazy"
								className="h-full w-full object-cover"
							/>
						</div>
						<div className="mt-4 flex items-baseline justify-between gap-4">
							<h2 className="font-display text-4xl uppercase transition-colors group-hover:text-accent">
								{project.title}
							</h2>
							<span className="text-muted text-sm">{project.year}</span>
						</div>
						<p className="mt-1 text-ink/70">{project.summary}</p>
					</Link>
				))}
			</Reveal>
		</main>
	);
}
