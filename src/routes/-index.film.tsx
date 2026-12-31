import { useRef } from "react";
import { useMotion } from "@/hooks/use-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { measureScreen, stackedQuery } from "@/lib/layout";
import { easeInOut } from "@/lib/math";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { firstName, Name } from "./-index.name";
import { FILM_HEIGHT, followScroll, MEET, STORY_TOP } from "./-index.timeline";

/** Where the film is, at the start of the scroll. It grows to the whole screen. */
export const filmFrame =
	"absolute inset-0 [transform:scale(0.4)] stacked:[transform:scale(0.52)]";

/**
 * The home screen. The film grows to the whole screen while the name travels
 * from the corners to its centre.
 */
export function Film() {
	const sceneRef = useRef<HTMLDivElement>(null);

	useMotion((reduced) => {
		const scene = sceneRef.current;
		const video = scene?.querySelector("video");
		if (!scene || !video) return;

		const letters = gsap.utils.toArray<HTMLElement>("[data-letter]");
		/** How far each letter travels to the centre, and how much it grows on the way. */
		let paths: { x: number; y: number }[] = [];
		let grow = 1;

		const linear = { defaults: { ease: "none" } };
		const timeline = gsap.timeline(linear);
		const across = {
			x: (index: number) => paths[index]?.x ?? 0,
			scale: () => grow,
			ease: easeInOut,
		};
		// A little earlier down than across, which bends the path.
		const down = {
			y: (index: number) => paths[index]?.y ?? 0,
			ease: (t: number) => easeInOut(t ** 0.82),
		};
		const travel = { duration: 0.83, stagger: 0.014 };
		const meet = gsap
			.timeline(linear)
			.to("[data-cue]", { opacity: 0, duration: 0.1 }, 0)
			.to("[data-frame]", { scale: 1, duration: 0.92, ease: easeInOut }, 0)
			.to("[data-shade]", { opacity: 0.42, duration: 0.68 }, 0.12)
			.to(letters, { ...across, ...travel }, 0.03)
			.to(letters, { ...down, ...travel }, 0.03);
		timeline
			.add(meet.timeScale(1 / MEET), 0)
			// While the story covers the film.
			.to("[data-scene]", { yPercent: -14, duration: 1 }, STORY_TOP - 1);
		followScroll(timeline, {
			onRefreshInit() {
				timeline.progress(0, true);
				const { width, height, stacked } = measureScreen();
				const origin = scene.getBoundingClientRect();
				const boxes = letters.map((letter) => letter.getBoundingClientRect());
				const gap = (boxes[0]?.height ?? 0) * 0.36;
				const line = boxes.reduce((sum, box) => sum + box.width, gap);
				grow = (width * (stacked ? 0.88 : 0.64)) / line;
				let x = (width - line * grow) / 2;
				paths = boxes.map((box, index) => {
					if (index === firstName.length) x += gap * grow;
					const path = {
						x: x - (box.left - origin.left),
						y: (height - box.height * grow) / 2 - (box.top - origin.top),
					};
					x += box.width * grow;
					return path;
				});
			},
		});

		const layout = matchMedia(stackedQuery);
		// A video keeps the source it started with, so the other layout's film has
		// to be loaded. The picture stands in for it meanwhile.
		layout.onchange = () => {
			gsap.set("[data-still]", { autoAlpha: 1 });
			video.load();
			video.pause();
		};
		if (reduced) {
			video.pause();
			return () => {
				layout.onchange = null;
			};
		}
		let inView = false;
		const follow = () => {
			if (!inView) video.pause();
			// Never before it can play without stopping; until then the picture stays.
			else if (video.readyState === video.HAVE_ENOUGH_DATA) {
				// Refused in low power mode.
				video.play().catch(() => {});
			}
		};
		video.oncanplaythrough = follow;
		// Its edge would show as a thin line around the film.
		video.ontimeupdate = () => {
			if (video.currentTime > 0) gsap.set("[data-still]", { autoAlpha: 0 });
		};
		ScrollTrigger.create({
			start: -1,
			end: `+=${STORY_TOP * 100}%`,
			onToggle({ isActive }) {
				inView = isActive;
				follow();
			},
		});
		return () => {
			layout.onchange = null;
			video.oncanplaythrough = null;
			video.ontimeupdate = null;
			video.pause();
		};
	}, sceneRef);

	return (
		<section
			id="home"
			aria-label={site.name}
			className="relative bg-brown"
			style={{ height: `${FILM_HEIGHT * 100}lvh` }}
		>
			<div ref={sceneRef} className="sticky top-0 h-lvh overflow-clip bg-brown">
				<div data-scene className="absolute inset-0 will-change-transform">
					<div
						data-frame
						className={cn(filmFrame, "overflow-hidden will-change-transform")}
					>
						{/* Under the film: shows at once, and stays until the film plays. */}
						<picture data-still>
							<source media={stackedQuery} srcSet="/film/tall.webp" />
							<img
								src="/film/wide.webp"
								alt=""
								fetchPriority="high"
								className="absolute inset-0 size-full object-cover"
							/>
						</picture>
						<video
							autoPlay
							muted
							loop
							playsInline
							preload="auto"
							aria-hidden
							className="absolute inset-0 size-full object-cover"
						>
							{/* The first of each pair is sharper; not every browser plays it. */}
							<source
								media={stackedQuery}
								src="/film/tall-hevc.mp4"
								type='video/mp4; codecs="hvc1.1.6.L150.90"'
							/>
							<source
								media={stackedQuery}
								src="/film/tall.mp4"
								type="video/mp4"
							/>
							<source
								src="/film/wide-hevc.mp4"
								type='video/mp4; codecs="hvc1.1.6.L150.90"'
							/>
							<source src="/film/wide.mp4" type="video/mp4" />
						</video>
						<div data-shade className="absolute inset-0 bg-brown opacity-0" />
					</div>
					<h1 className="frame">
						<span className="sr-only">{site.name}</span>
						<Name />
					</h1>
				</div>
				<div className="frame pointer-events-none">
					<p data-cue className="cue">
						Scroll
					</p>
				</div>
			</div>
		</section>
	);
}
