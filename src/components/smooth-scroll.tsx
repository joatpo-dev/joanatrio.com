import Lenis from "lenis";
import { useMotion } from "@/hooks/use-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

let lenis: Lenis | null = null;

/** The active Lenis instance, or null while motion is off. */
export const getLenis = () => lenis;

export function SmoothScroll() {
	useMotion((reduced) => {
		// The sections measure their letters.
		document.fonts.ready.then(() => ScrollTrigger.refresh());
		if (reduced) return;
		const instance = new Lenis({ lerp: 0.11 });
		lenis = instance;
		// One clock for both, so the page and its animations move in the same frame.
		const advance = (time: number) => instance.raf(time * 1000);
		instance.on("scroll", ScrollTrigger.update);
		gsap.ticker.add(advance);
		gsap.ticker.lagSmoothing(0);
		return () => {
			gsap.ticker.remove(advance);
			instance.destroy();
			lenis = null;
		};
	});

	return null;
}
