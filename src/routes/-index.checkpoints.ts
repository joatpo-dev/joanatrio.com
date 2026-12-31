import type Lenis from "lenis";
import { getLenis } from "@/components/smooth-scroll";
import { useMotion } from "@/hooks/use-motion";
import { clamp } from "@/lib/math";
import { checkpoints, LINKS_START, LINKS_STOP } from "./-index.timeline";

/** Share of the way to the next checkpoint that is enough to be taken there. */
const COMMIT = 0.05;
/** Too close to a checkpoint to be worth moving, in screens. */
const CLOSE = 0.01;
/** Without wheel events for this long, in ms, the hand is off the wheel. */
const WHEEL_QUIET = 80;
/** Without native scrolling for this long, in ms, a finger's momentum is spent. */
const NATIVE_QUIET = 90;

/**
 * Glides to `to`, leaving at the speed the page already has, so there is no
 * seam between the visitor's scroll and the checkpoint's pull.
 */
function glide(lenis: Lenis, to: number, screen: number) {
	const distance = to - lenis.animatedScroll;
	const screens = Math.abs(distance) / screen;
	// Calmer to and from the links, and slow enough to see the bar become the mark.
	const calm = Math.max(to, lenis.animatedScroll) > LINKS_START * screen;
	const pace = calm
		? clamp(0.7 + screens * 0.9, 0.7, 2.9)
		: clamp(0.6 + screens * 0.5, 0.6, 1.3);
	// Lenis closes this share of the remaining distance per second.
	const speed =
		(lenis.targetScroll - lenis.animatedScroll) *
		(lenis.options.lerp ?? 0) *
		60;
	// A curve steeper than 3 would overshoot, so a fast page arrives sooner instead.
	const duration =
		speed / distance > 0 ? clamp((3 * distance) / speed, 0.35, pace) : pace;
	// Below 0 it turns back gently.
	const start = clamp((speed * duration) / distance, -1, 3);
	lenis.scrollTo(to, {
		duration,
		// Starts with slope `start` and ends at rest.
		easing: (t) => start * t * (1 - t) ** 2 + t * t * (3 - 2 * t),
		userData: { guided: true },
	});
}

/**
 * Pulls the page to a checkpoint as soon as the visitor lets go: the wheel goes
 * quiet, a trackpad's momentum fades, or a finger's momentum is spent. Never
 * while a finger or button is down, and never with reduced motion, where Lenis
 * is off.
 */
export function useCheckpoints() {
	useMotion((reduced) => {
		const lenis = getLenis();
		if (reduced || !lenis) return;
		let timer: ReturnType<typeof setTimeout>;
		let held = false;
		/**
		 * The running stream of wheel events: `from` is where it set off, `caught`
		 * whether the links already stopped it.
		 */
		const wheel = { time: 0, size: 0, peak: 0, from: 0, caught: false };

		/** On its way somewhere already: to a checkpoint, or where a link leads. */
		const guided = () =>
			lenis.isScrolling === "smooth" && lenis.userData.guided === true;

		/** Same unit as the timeline: the screen without the phone's address bar. */
		const measure = () => document.getElementById("closing")?.offsetHeight;

		/** Pulls the page to a checkpoint after `delay`, unless something moves it first. */
		const settleIn = (delay: number) => {
			clearTimeout(timer);
			timer = setTimeout(() => {
				const screen = measure();
				if (held || !screen || guided()) return;
				const heading = lenis.targetScroll / screen;
				const now = lenis.animatedScroll / screen;
				const direction = Math.sign(heading - now) || lenis.direction;
				const index = checkpoints.findLastIndex((stop) => stop <= heading);
				const before = checkpoints[index];
				const after = checkpoints[index + 1];
				// Past the last checkpoint.
				if (before === undefined || after === undefined) return;
				const travelled = (heading - before) / (after - before);
				const onward =
					direction >= 0 ? travelled > COMMIT : travelled > 1 - COMMIT;
				const to = onward ? after : before;
				if (Math.abs(to - now) >= CLOSE) glide(lenis, to * screen, screen);
			}, delay);
		};

		/** Lenis asks before handling each event; false leaves it to us. */
		lenis.options.virtualScroll = ({ deltaY, event }) => {
			if (!(event instanceof WheelEvent) || event.ctrlKey) return true;
			const size = Math.abs(deltaY);
			const streaming = event.timeStamp - wheel.time < 100;
			// A trackpad keeps sending ever smaller steps after the fingers lift.
			const shrinking = streaming && size <= wheel.size * 1.25 + 1;
			wheel.peak = streaming ? Math.max(wheel.peak, size) : size;
			const fading = shrinking && wheel.peak > 10 && size < wheel.peak * 0.25;
			// Still at full strength after being caught: a wheel being turned, not
			// momentum. It may go on once the page has arrived.
			const insisting = wheel.caught && !guided() && size >= wheel.peak * 0.9;
			if (!shrinking || insisting) {
				wheel.from = lenis.animatedScroll;
				wheel.caught = false;
			}
			wheel.time = event.timeStamp;
			wheel.size = size;
			if ((fading || wheel.caught) && guided()) {
				event.preventDefault();
				return false;
			}
			// One hard flick never carries past the links unseen.
			const screen = measure();
			if (screen) {
				const stop = LINKS_STOP * screen;
				const before = wheel.from - stop;
				const after = lenis.targetScroll + deltaY - stop;
				if (Math.abs(before) > 0.05 * screen && before * after < 0) {
					event.preventDefault();
					wheel.caught = true;
					const arrived =
						Math.abs(stop - lenis.animatedScroll) < CLOSE * screen;
					if (!arrived && !guided()) glide(lenis, stop, screen);
					return false;
				}
			}
			settleIn(fading ? 0 : WHEEL_QUIET);
			return true;
		};

		const release = () => {
			held = false;
			settleIn(NATIVE_QUIET);
		};

		const listeners = new AbortController();
		const options = { passive: true, signal: listeners.signal };
		addEventListener(
			"scroll",
			() => {
				// Touch, keyboard and scrollbar. Wheels are handled above.
				if (lenis.isScrolling === "native") settleIn(NATIVE_QUIET);
			},
			options,
		);
		for (const type of ["pointerdown", "touchstart"])
			addEventListener(
				type,
				() => {
					held = true;
				},
				options,
			);
		// A touch that starts scrolling cancels its pointer, but the finger is
		// still down: only touchend counts then.
		addEventListener("touchend", release, options);
		addEventListener("touchcancel", release, options);
		// After dragging the scrollbar there may be no pointerup, only movement.
		for (const type of ["pointerup", "pointermove"] as const)
			addEventListener(
				type,
				(event) => {
					if (held && event.pointerType !== "touch" && !event.buttons)
						release();
				},
				options,
			);
		return () => {
			clearTimeout(timer);
			listeners.abort();
			lenis.options.virtualScroll = undefined;
		};
	});
}
