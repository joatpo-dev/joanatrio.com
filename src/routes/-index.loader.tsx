import { useRef } from "react";
import { useMotion } from "@/hooks/use-motion";
import { gsap } from "@/lib/gsap";
import { stackedQuery } from "@/lib/layout";
import { drawMarkLine } from "@/lib/mark-line";
import { easeInOut } from "@/lib/math";
import { themes } from "@/lib/story";
import { pixelRatio } from "@/lib/webgl";
import { filmFrame } from "./-index.film";
import { Name } from "./-index.name";

/** Share of the progress that is the film. The pictures are the rest. */
const FILM_SHARE = 0.5;
/** After this many seconds the page opens with what it has. */
const PATIENCE = 10;

let open = () => {};
/** The page shows and has its film, so what it doesn't need at once can start loading. */
export const opened = new Promise<void>((resolve) => {
	open = resolve;
});

/**
 * Covers the page until the film can play without stopping, and every picture
 * and the lettering have arrived. The site's mark only shows when that takes over
 * 1.5 seconds, and is drawn as they do. Then its square becomes the film's frame,
 * and its ring a lens that opens onto the film, which is already playing.
 */
export function Loader({ onDone }: { onDone: () => void }) {
	const rootRef = useRef<HTMLDivElement>(null);

	useMotion((reduced) => {
		const root = rootRef.current;
		const canvas = root?.querySelector("canvas");
		const context = canvas?.getContext("2d");
		const wait = root?.querySelector("[data-wait]");
		const film = root?.querySelector("[data-film]");
		const label = root?.querySelector("p");
		const nav = document.querySelector("nav");
		const video = document.querySelector<HTMLVideoElement>("#home video");
		if (
			!root ||
			!canvas ||
			!context ||
			!wait ||
			!film ||
			!label ||
			!nav ||
			!video
		)
			return;

		const mark = { drawn: 0, grow: 0, open: 0, clear: 0, line: 1 };
		const draw = () => {
			const { clientWidth: width, clientHeight: height } = canvas;
			const ratio = pixelRatio();
			const across = Math.round(width * ratio);
			const down = Math.round(height * ratio);
			if (canvas.width !== across) canvas.width = across;
			if (canvas.height !== down) canvas.height = down;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			const frame = film.getBoundingClientRect();
			drawMarkLine(context, mark, { width, height, frame });
		};
		gsap.ticker.add(draw);

		let stopped = false;
		/** Draws the mark up to `drawn`, from 0 to 1, with the number beside it. */
		const progress = (drawn: number, onComplete?: () => void) => {
			if (stopped) return;
			gsap.to(mark, {
				drawn,
				duration: 0.8,
				overwrite: true,
				onUpdate() {
					label.textContent = `${Math.round(mark.drawn * 100)}%`;
				},
				onComplete,
			});
		};

		const pictures = [
			matchMedia(stackedQuery).matches ? "/film/tall.webp" : "/film/wide.webp",
			...themes
				.flatMap(({ above, middle, below }) => [...above, ...middle, ...below])
				.map(({ image }) => image),
		];
		let picturesLoaded = 0;
		const advance = () => {
			const { buffered, duration } = video;
			const filmLoaded = buffered.length
				? buffered.end(buffered.length - 1) / duration
				: 0;
			// Full only once the page can open.
			progress(
				0.97 *
					(FILM_SHARE * filmLoaded +
						((1 - FILM_SHARE) * picturesLoaded) / pictures.length),
			);
		};
		video.onprogress = advance;

		const until = (condition: () => boolean) =>
			new Promise<void>((resolve) => {
				const check = () => {
					if (!condition()) return;
					gsap.ticker.remove(check);
					resolve();
				};
				gsap.ticker.add(check);
			});
		// The browser has enough of the film, or can't load it: the file fails, or
		// a phone in low power mode refuses it.
		const filmSettled = () => video.networkState !== video.NETWORK_LOADING;
		const filmReady = until(
			() =>
				reduced ||
				filmSettled() ||
				// The rest arrives while it plays.
				video.readyState === video.HAVE_ENOUGH_DATA,
		);
		const everything = Promise.all([
			filmReady,
			document.fonts.ready,
			...pictures.map(
				(source) =>
					new Promise<void>((resolve) => {
						const picture = new Image();
						// What fails to load doesn't hold the page back.
						picture.onload = picture.onerror = () => {
							picturesLoaded++;
							advance();
							resolve();
						};
						picture.src = source;
					}),
			),
		]);
		// The cover can be up long before this script arrives.
		const covered =
			Number(document.timeline.currentTime) -
			Number(
				wait.getAnimations()[0]?.startTime ?? document.timeline.currentTime,
			);
		const patience = new Promise((resolve) =>
			setTimeout(resolve, PATIENCE * 1000 - covered),
		);

		let shown = false;
		const leave = () => {
			// Nothing may slow the film down while it is still arriving.
			until(filmSettled).then(open);
			// Without the mark, or away from the start, nothing can become the film.
			if (reduced || !shown || scrollY > 1) {
				gsap
					.timeline({
						defaults: { duration: 0.35, ease: "none" },
						onComplete: onDone,
					})
					.to(root, { opacity: 0 }, 0)
					.to(nav, { opacity: 1 }, 0);
				return;
			}
			gsap
				.timeline({ onComplete: onDone })
				// The canvas covers the page from here on.
				.set(root, { backgroundColor: "transparent" }, 0)
				.to(mark, { grow: 1, duration: 0.6, ease: "power3.inOut" }, 0)
				.to(mark, { clear: 1, duration: 0.2, ease: "none" }, 0.42)
				.to(mark, { open: 1, duration: 0.75, ease: "power2.inOut" }, 0.42)
				.to(mark, { line: 0, duration: 0.4, ease: "power1.in" }, 0.85)
				.to(label, { opacity: 0, duration: 0.25 }, 0.3)
				.to(
					root.querySelectorAll("[data-letter]"),
					{ y: 0, duration: 0.57, stagger: 0.03, ease: "power2.out" },
					0.63,
				)
				.call(
					() => {
						label.textContent = "Scroll";
					},
					undefined,
					0.95,
				)
				.to([nav, label], { opacity: 1, duration: 0.5, ease: easeInOut }, 1);
		};
		Promise.race([everything, patience]).then(() => {
			shown = Number(getComputedStyle(wait).opacity) > 0;
			if (shown) progress(1, leave);
			else {
				gsap.set(wait, { visibility: "hidden" });
				leave();
			}
			// Whatever arrives from now on no longer moves the mark.
			stopped = true;
		});

		return () => {
			stopped = true;
			video.onprogress = null;
			gsap.killTweensOf(mark);
			gsap.ticker.remove(draw);
		};
	}, rootRef);

	return (
		<div
			ref={rootRef}
			data-loader
			data-lenis-prevent
			data-nosnippet
			aria-hidden
			className="fixed inset-x-0 top-0 z-10 noscript:hidden h-lvh touch-none overflow-clip bg-brown"
		>
			{/* Exactly over the film. */}
			<div data-film className={filmFrame} />
			{/* Quick connections never get to see it. */}
			<div
				data-wait
				className="absolute inset-0 animate-[appear_300ms_1500ms_both]"
			>
				<canvas className="absolute inset-0 size-full" />
				<div className="frame">
					<p className="cue tabular-nums">0%</p>
				</div>
			</div>
			<div className="frame">
				<Name hidden />
			</div>
		</div>
	);
}
