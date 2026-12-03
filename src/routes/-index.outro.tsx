import { useRef } from "react";
import { Contact } from "@/components/contact";
import { getLenis } from "@/components/smooth-scroll";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, ScrollTrigger, scrub, useGSAP } from "@/lib/motion";

/** Scroll distance of the outro, in % of the viewport height: what the last scene grows by. */
export const OUTRO_SCROLL = 150;

/**
 * Closing layer over the last project's scene, the hero played backwards: a
 * dusk sheet with "Let's talk" cut out closes in over the scene, and the
 * letters shrink onto Contact's heading, then fill with ink as Contact shows.
 * It has its own sticky frame, so a Contact taller than the screen can still
 * scroll to its footer. `start` is where the outro begins, in % of the
 * viewport height from the scene's top.
 */
export function Outro({ start }: { start: number }) {
	const ref = useRef<HTMLDivElement>(null);
	const reduced = useReducedMotion();

	useGSAP(
		() => {
			const frame = ref.current?.querySelector("[data-outro]");
			const hole = frame?.querySelector("[data-hole]");
			const contact = frame?.querySelector("#contact");
			const heading = contact?.querySelector("h2");
			const intro = heading?.parentElement;
			const footer = contact?.querySelector("footer");
			if (!frame || !hole || !contact || !heading || !intro || !footer) {
				return;
			}

			const outro = gsap.timeline({
				defaults: { ease: "none" },
				scrollTrigger: {
					trigger: ref.current,
					start: `top -${start}%`,
					// The page end, from layout. On phones ScrollTrigger's % is a 100vh
					// taller than the scene's svh, so `+=OUTRO_SCROLL%` would end past it.
					end: "bottom bottom",
					scrub,
					invalidateOnRefresh: true,
				},
			});

			if (reduced) {
				gsap.set(hole, { opacity: 0 });
				outro
					.fromTo(
						"[data-sheet]",
						{ opacity: 0 },
						{ opacity: 1, duration: 0.4 },
						0,
					)
					.fromTo(
						[intro, footer],
						{ opacity: 0 },
						{ opacity: 1, duration: 0.3 },
						0.4,
					)
					// Its links take clicks only once it shows; until then they fall through to the scene.
					.set(contact, { pointerEvents: "auto" }, 0.7)
					.to({}, { duration: 0.3 });
				return;
			}

			// The heading's text box in the frame's coordinates, which the sheet shares.
			const text = () => {
				const range = document.createRange();
				range.selectNodeContents(heading);
				const box = range.getBoundingClientRect();
				const origin = frame.getBoundingClientRect();
				return {
					x: box.left - origin.left,
					y: box.top - origin.top + box.height / 2,
					width: box.width,
				};
			};
			// Lay the hole over the heading, again whenever the layout changes.
			const place = () => {
				const { x, y, width } = text();
				// textLength pins the run to the heading's width, for browsers that
				// space SVG text differently from HTML.
				gsap.set(hole, { attr: { x, y, textLength: width } });
			};
			place();
			ScrollTrigger.addEventListener("refreshInit", place);
			// Anton changes the heading's width once it loads.
			document.fonts.ready.then(() => ScrollTrigger.refresh());

			// The letters start centred on the screen and drift onto the heading.
			const fromCenter = (axis: "x" | "y") => () => {
				const box = text();
				return axis === "x"
					? window.innerWidth / 2 - (box.x + box.width / 2)
					: window.innerHeight / 2 - box.y;
			};

			outro
				.fromTo(
					"[data-sheet]",
					{ opacity: 0 },
					{ opacity: 1, duration: 0.3 },
					0.05,
				)
				.fromTo(
					hole,
					// The origin is set from the start and never smoothed: GSAP would
					// otherwise shift the letters to hide the origin moving under scale 9.
					{
						scale: 9,
						x: fromCenter("x"),
						y: fromCenter("y"),
						transformOrigin: "50% 50%",
						smoothOrigin: false,
					},
					{
						scale: 1,
						x: 0,
						y: 0,
						duration: 0.6,
						ease: "power2.out",
					},
					0.05,
				)
				// The heading fills the hole with ink, then the hole closes behind it.
				.fromTo(intro, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.7)
				.to(hole, { opacity: 0, duration: 0.01 }, 0.8)
				.fromTo(
					footer,
					{ y: 30, opacity: 0 },
					{ y: 0, opacity: 1, duration: 0.15 },
					0.8,
				)
				.set(contact, { pointerEvents: "auto" }, 0.8)
				.to({}, { duration: 0.05 });

			return () => ScrollTrigger.removeEventListener("refreshInit", place);
		},
		{ scope: ref, dependencies: [reduced, start], revertOnUpdate: true },
	);

	// Contact stays in the accessibility tree while hidden. Tabbing into it
	// jumps to the page end, where it shows.
	const showOnFocus = (event: React.FocusEvent) => {
		if (!event.target.matches(":focus-visible")) return;
		requestAnimationFrame(() => {
			const end = document.documentElement.scrollHeight - window.innerHeight;
			const lenis = getLenis();
			if (lenis) lenis.scrollTo(end, { immediate: true });
			else window.scrollTo(0, end);
		});
	};

	return (
		<div ref={ref} className="pointer-events-none absolute inset-0">
			{/* biome-ignore lint/a11y/noStaticElementInteractions: catches focus bubbling up from Contact's links; the div itself never takes focus. */}
			<div data-outro onFocus={showOnFocus} className="sticky top-0 min-h-svh">
				{/* The markup is the outro's start state (sheet and Contact hidden), so nothing shows before hydration. */}
				<svg
					data-sheet
					aria-hidden
					className="absolute inset-0 h-full w-full opacity-0"
				>
					<mask id="contact-window">
						<rect width="100%" height="100%" fill="white" />
						{/* Same text and type as Contact's heading; `place` puts it on top. */}
						<text
							data-hole
							dominantBaseline="central"
							className="font-display text-display uppercase"
						>
							Let's talk
						</text>
					</mask>
					<rect
						width="100%"
						height="100%"
						fill="var(--color-dusk)"
						mask="url(#contact-window)"
					/>
				</svg>
				<Contact reveal={false} className="bg-transparent [&>*]:opacity-0" />
			</div>
		</div>
	);
}
