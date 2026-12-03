import { useRef, useState } from "react";
import { getLenis } from "@/components/smooth-scroll";
import { loaderSkipped, markLoaderDone, playIntro } from "@/lib/intro";
import { gsap, useGSAP } from "@/lib/motion";
import { site } from "@/lib/site";

/**
 * Loading screen used on initialization. Counts to 100, then lifts away while
 * the monogram flies into the nav logo and the hero plays.
 *
 * It runs once per browser session and never with reduced motion. That check
 * lives in `introScript` (src/lib/intro.ts), which runs before first paint so
 * a skipped loader never flashes. The loader stops smooth scrolling while it
 * runs and unmounts when done.
 */
export function Loader() {
	const ref = useRef<HTMLDivElement>(null);
	const [done, setDone] = useState(false);

	useGSAP(
		() => {
			if (loaderSkipped()) {
				setDone(true);
				return;
			}

			const lenis = getLenis();
			lenis?.stop();
			const finish = () => {
				markLoaderDone();
				lenis?.start();
				setDone(true);
			};

			const count = { value: 0 };
			const counter = ref.current?.querySelector("[data-count]");
			const mono = ref.current?.querySelector("[data-mono]");
			const logo = document.querySelector("[data-logo]");
			if (!counter || !mono || !logo) {
				playIntro();
				return finish();
			}

			const flyToLogo = (axis: "x" | "y" | "scale") => () => {
				const from = mono.getBoundingClientRect();
				const to = logo.getBoundingClientRect();
				if (axis === "scale") return to.height / from.height;
				return axis === "x"
					? to.left + to.width / 2 - (from.left + from.width / 2)
					: to.top + to.height / 2 - (from.top + from.height / 2);
			};

			gsap
				.timeline({ onComplete: finish })
				.to(count, {
					value: 100,
					duration: 0.8,
					ease: "power2.inOut",
					onUpdate: () => {
						counter.textContent = String(Math.round(count.value));
					},
				})
				.call(playIntro)
				.to("[data-loader-bg]", {
					yPercent: -100,
					duration: 0.7,
					ease: "expo.inOut",
				})
				.to(counter, { opacity: 0, duration: 0.3 }, "<")
				.to(
					mono,
					{
						x: flyToLogo("x"),
						y: flyToLogo("y"),
						scale: flyToLogo("scale"),
						duration: 0.7,
						ease: "expo.inOut",
					},
					"<",
				);
		},
		{ scope: ref },
	);

	if (done) return null;

	return (
		<div
			ref={ref}
			data-loader
			aria-hidden
			className="fixed inset-0 z-50 flex items-center justify-center"
		>
			<div data-loader-bg className="absolute inset-0 bg-dusk" />
			<span
				data-mono
				className="relative font-display text-[clamp(6rem,20vw,14rem)] leading-none"
			>
				{site.initials}
			</span>
			<span
				data-count
				className="absolute right-5 bottom-5 font-display text-5xl text-muted tabular-nums md:right-10 md:bottom-8 md:text-7xl"
			>
				0
			</span>
		</div>
	);
}
