import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, scrub, useGSAP } from "@/lib/motion";
import { type Project, projects } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Hero, INTRO_SCROLL } from "./-index.hero";
import { OUTRO_SCROLL, Outro } from "./-index.outro";

// Scroll distances in % of the viewport height, counted from the point where a
// scene settles: fully risen or, for the first, once the hero's intro ends. The
// title fills from FILL_START before that point to FILL_END after it, then stays
// on screen for HOLD before the next scene starts rising over it.
const FILL_START = 30;
const FILL_END = 30;
const HOLD = 20;

/**
 * Settle, fill and hold, then the 100svh the next scene rises over it (or the
 * outro, for the last), plus the scene's own pinned viewport.
 */
const sceneHeight = (settle: number, last: boolean) =>
	settle + FILL_END + HOLD + (last ? OUTRO_SCROLL : 100) + 100;

/**
 * Each scene after the first pulls up 100svh over the one before (-mt), so its
 * card rises over a scene that is still pinned. The pinning itself is plain
 * `position: sticky`. The first scene carries the hero on top instead, and the
 * last the outro into Contact.
 */
export function ProjectScenes() {
	return (
		<section aria-label="Selected projects">
			{projects.map((project, index) => (
				<Scene key={project.slug} project={project} index={index} />
			))}
		</section>
	);
}

function Scene({ project, index }: { project: Project; index: number }) {
	const ref = useRef<HTMLDivElement>(null);
	const reduced = useReducedMotion();
	const first = index === 0;
	const last = index === projects.length - 1;
	const settle = first ? INTRO_SCROLL : 0;
	const outroStart = settle + FILL_END + HOLD;

	useGSAP(
		() => {
			// Leaving, for the last: the copy clears as the outro's sheet closes in,
			// hidden (autoAlpha) so it takes no clicks or focus under it. With motion
			// it clears sooner and the image keeps pushing in behind the letters.
			// Ends at "bottom bottom", the page end, like the outro.
			if (last) {
				const leaving = gsap
					.timeline({
						defaults: { ease: "none" },
						scrollTrigger: {
							trigger: ref.current,
							start: `top ${-outroStart}%`,
							end: "bottom bottom",
							scrub,
						},
					})
					.to({}, { duration: 1 }, 0)
					.to(
						"[data-copy]",
						{ autoAlpha: 0, duration: reduced ? 0.4 : 0.12 },
						0,
					);
				if (!reduced)
					leaving.to("[data-card]", { scale: 1.08, duration: 1 }, 0);
			}

			if (reduced) {
				// Reduced motion: no movement, the first scene's copy just fades in after the hero.
				if (first) {
					gsap.from("[data-title], [data-detail]", {
						opacity: 0,
						ease: "none",
						scrollTrigger: {
							trigger: ref.current,
							start: `top -${INTRO_SCROLL * 0.6}%`,
							end: `top -${INTRO_SCROLL}%`,
							scrub,
						},
					});
				}
				return;
			}

			// Rising: the card opens out from a dark, inset preview and lights up.
			if (!first) {
				gsap
					.timeline({
						defaults: { ease: "none" },
						scrollTrigger: {
							trigger: ref.current,
							start: "top bottom",
							end: "top top",
							scrub,
						},
					})
					.fromTo(
						"[data-card]",
						{ clipPath: "inset(14% 12% 0% 12% round 28px)" },
						{ clipPath: "inset(0% 0% 0% 0% round 0px)" },
						0,
					)
					.fromTo(
						"[data-card] img",
						{ scale: 1.25, yPercent: -6 },
						{ scale: 1, yPercent: 0 },
						0,
					)
					.fromTo("[data-shade]", { opacity: 0.85 }, { opacity: 0 }, 0);
			}

			// Settling: the title is pre-shown as an outline and fills with ink,
			// its tracking tightening; the details follow just behind.
			const title = ref.current?.querySelector("[data-title]");
			if (!title) return;
			title.classList.add("ghost-fill");
			gsap
				.timeline({
					defaults: { ease: "none" },
					scrollTrigger: {
						trigger: ref.current,
						start: `top ${FILL_START - settle}%`,
						end: `top ${-FILL_END - settle}%`,
						scrub,
					},
				})
				.from(title, { opacity: 0, duration: 0.15 }, 0)
				.fromTo(
					title,
					{ backgroundPosition: "100% 0", letterSpacing: "0.12em" },
					{
						backgroundPosition: "0% 0",
						letterSpacing: "0em",
						duration: 0.6,
						ease: "power1.out",
					},
					0,
				)
				.from(
					"[data-detail]",
					{ y: 30, opacity: 0, duration: 0.3, stagger: 0.08 },
					0.45,
				);

			return () => title.classList.remove("ghost-fill");
		},
		{ scope: ref, dependencies: [reduced], revertOnUpdate: true },
	);

	return (
		<div
			ref={ref}
			data-scene
			className={cn("relative", !first && "-mt-[100svh]")}
			style={{ height: `${sceneHeight(settle, last)}svh` }}
		>
			<div className="sticky top-0 h-svh overflow-hidden">
				<div data-card className="absolute inset-0">
					<img
						src={project.image}
						alt=""
						loading={first ? "eager" : "lazy"}
						className="h-full w-full object-cover"
					/>
					<div className="absolute inset-0 bg-linear-to-t from-dusk/90 via-dusk/20 to-dusk/40" />
					<div data-shade className="absolute inset-0 bg-dusk opacity-0" />
				</div>
				{first && <Hero />}
				<div
					data-copy
					className="relative flex h-full flex-col items-center justify-end gap-4 px-5 pb-16 text-center md:pb-20"
				>
					<p data-detail className="eyebrow">
						{String(index + 1).padStart(2, "0")} — {project.year}
					</p>
					<h2
						data-title
						className="font-display text-[clamp(3.5rem,11vw,10rem)] uppercase leading-[0.9]"
					>
						{project.title}
					</h2>
					<p data-detail className="max-w-md text-ink/80">
						{project.summary}
					</p>
					<Link
						data-detail
						to="/projects/$slug"
						params={{ slug: project.slug }}
						className="pill mt-2"
					>
						View project
					</Link>
				</div>
			</div>
			{last && <Outro start={outroStart} />}
		</div>
	);
}
