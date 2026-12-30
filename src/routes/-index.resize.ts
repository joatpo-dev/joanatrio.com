import { useEffect } from "react";
import { getLenis } from "@/components/smooth-scroll";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Fits the page to every new window size at once, and keeps the visitor at the
 * same place in the story. ScrollTrigger alone waits for the resizing to pause,
 * keeps the scroll in pixels, and skips small changes on touch screens.
 */
export function useResize() {
	useEffect(() => {
		// As wide as the page and one screen high, without the phone's address bar.
		const screen = document.getElementById("closing");
		if (!screen) return;
		let { offsetWidth: width, offsetHeight: height } = screen;
		/** Scroll position, in screens. */
		let place = scrollY / height;

		const fit = () => {
			if (screen.offsetWidth === width && screen.offsetHeight === height)
				return;
			width = screen.offsetWidth;
			height = screen.offsetHeight;
			const top = place * height;
			const lenis = getLenis();
			if (lenis) {
				lenis.resize();
				lenis.scrollTo(top, { immediate: true, force: true });
			} else scrollTo({ top, behavior: "instant" });
			ScrollTrigger.update();
			ScrollTrigger.refresh();
		};
		// Ahead of the sections' drawing in the next frame, so no canvas shows empty.
		const observer = new ResizeObserver(() => gsap.ticker.add(fit, true, true));
		observer.observe(screen);

		const listeners = new AbortController();
		addEventListener(
			"scroll",
			() => {
				// A page that gets shorter can push the scroll up before `fit` runs.
				if (screen.offsetHeight === height) place = scrollY / height;
			},
			{ passive: true, signal: listeners.signal },
		);
		return () => {
			observer.disconnect();
			gsap.ticker.remove(fit);
			listeners.abort();
		};
	}, []);
}
