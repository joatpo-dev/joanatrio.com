import { useRef } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { onIntro } from "@/lib/intro";
import { duration, ease, gsap, scrub, useGSAP } from "@/lib/motion";
import { placeholderImage, projects, site } from "@/lib/site";
import { cn } from "@/lib/utils";

// Project images first, then placeholders.
const collage = [
	...projects.map((project) => project.image),
	...["lumen", "atlas", "studio", "signal"].map(placeholderImage),
];

// Fills a 2×2 grid on phones and a 5×2 grid from md up.
const tiles = [
	"",
	"row-span-2 md:col-span-2",
	"",
	"hidden md:block row-span-2",
	"hidden md:block",
	"hidden md:block",
].map((layout, i) => ({ layout, src: collage[i % collage.length] }));

/** Scroll distance of the intro, in % of the viewport height. */
export const INTRO_SCROLL = 150;

/**
 * Opening layer, drawn over the first project's scene. Scrolling scatters the
 * collage, turns the name into a window onto the project image (a dusk sheet
 * with the letters cut out), then zooms through the letters into the scene.
 */
export function Hero() {
	const ref = useRef<HTMLDivElement>(null);
	const reduced = useReducedMotion();

	useGSAP(
		() => {
			const scroll = {
				trigger: ref.current?.closest("[data-scene]"),
				start: "top top",
				end: `+=${INTRO_SCROLL}%`,
				scrub,
				invalidateOnRefresh: true,
			};

			if (reduced) {
				gsap.to(ref.current, {
					opacity: 0,
					ease: "none",
					scrollTrigger: scroll,
				});
				return;
			}

			// Load-in targets wrappers; the scroll timeline targets what they wrap.
			const intro = gsap
				.timeline({ paused: true })
				.from("[data-tile] img", {
					scale: 1.2,
					opacity: 0,
					duration: duration.page,
					ease,
					stagger: 0.06,
				})
				.from(
					"[data-name-wrap]",
					{ yPercent: 30, opacity: 0, duration: duration.page, ease },
					0.2,
				)
				.from(
					"[data-hero-meta]",
					{ y: 16, opacity: 0, duration: duration.hover, ease },
					0.5,
				);

			const fromCenter = (axis: "x" | "y") => (_: number, tile: Element) => {
				const box = tile.getBoundingClientRect();
				return axis === "x"
					? (box.left + box.width / 2 - window.innerWidth / 2) * 0.9
					: (box.top + box.height / 2 - window.innerHeight / 2) * 0.9;
			};

			gsap
				.timeline({ scrollTrigger: scroll })
				.to(
					"[data-hero-meta] > *",
					{ opacity: 0, duration: 0.15, ease: "none" },
					0,
				)
				.to(
					"[data-tile]",
					{
						x: fromCenter("x"),
						y: fromCenter("y"),
						scale: 1.35,
						opacity: 0,
						duration: 0.4,
						ease: "power1.in",
					},
					0,
				)
				.to("[data-name]", { opacity: 0, duration: 0.2, ease: "none" }, 0.15)
				.fromTo(
					"[data-hole]",
					{ scale: 1 },
					{
						scale: 9,
						transformOrigin: "50% 50%",
						duration: 0.6,
						ease: "power2.in",
					},
					0.4,
				)
				.to(
					"[data-window]",
					{ opacity: 0, duration: 0.25, ease: "none" },
					0.75,
				);

			return onIntro(() => intro.play());
		},
		{ scope: ref, dependencies: [reduced], revertOnUpdate: true },
	);

	return (
		<div ref={ref} className="pointer-events-none absolute inset-0">
			<h1 className="sr-only">{site.name}</h1>
			<svg data-window aria-hidden className="absolute inset-0 h-full w-full">
				<mask id="name-window">
					<rect width="100%" height="100%" fill="white" />
					<NameText data-hole fill="black" />
				</mask>
				<rect
					width="100%"
					height="100%"
					fill="var(--color-dusk)"
					mask="url(#name-window)"
				/>
			</svg>
			<div className="relative flex h-full flex-col items-center justify-center px-5 pt-20 pb-6 md:px-10">
				<div className="grid h-[62svh] w-full max-w-6xl grid-cols-2 grid-rows-2 gap-3 md:grid-cols-5">
					{tiles.map((tile, i) => (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed grid slots that never reorder.
							key={i}
							data-tile
							className={cn("overflow-hidden rounded-2xl", tile.layout)}
						>
							<img
								src={tile.src}
								alt=""
								className="h-full w-full object-cover"
							/>
						</div>
					))}
				</div>
				<div
					data-hero-meta
					className="mt-6 flex w-full max-w-6xl items-end justify-between gap-6"
				>
					<div>
						<p className="font-medium uppercase">{site.role}</p>
						<p className="eyebrow mt-1">{site.status}</p>
					</div>
					<p className="text-muted text-sm">Scroll ↓</p>
				</div>
			</div>
			{/* Same box and text as the hole, so the ink name sits exactly over it. */}
			<div data-name-wrap className="absolute inset-0">
				<svg
					data-name
					aria-hidden
					className="h-full w-full drop-shadow-[0_8px_40px_rgb(22_20_28/0.7)]"
				>
					<NameText fill="var(--color-ink)" />
				</svg>
			</div>
		</div>
	);
}

function NameText(props: React.SVGProps<SVGTextElement>) {
	return (
		<text
			x="50%"
			y="50%"
			textAnchor="middle"
			dominantBaseline="central"
			className="font-display text-display uppercase"
			{...props}
		>
			{site.name}
		</text>
	);
}
