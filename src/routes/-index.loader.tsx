import { useRef } from "react";
import { useMotion } from "@/hooks/use-motion";
import { BONE, drawBand } from "@/lib/band";
import { gsap } from "@/lib/gsap";
import { stackedQuery } from "@/lib/layout";
import { easeInOut } from "@/lib/math";
import { themes } from "@/lib/story";
import { cn } from "@/lib/utils";
import { pixelRatio } from "@/lib/webgl";
import { filmFrame } from "./-index.film";
import { Name } from "./-index.name";

/** Share of the progress that is the film. The pictures are the rest. */
const FILM_SHARE = 0.5;
/** After this many seconds the page opens with what it has. */
const PATIENCE = 10;
/** The inside of the band: bone in the shade. */
const SHADE = "#8d8274";

let open = () => {};
/** The page shows and has its film, so what it doesn't need at once can start loading. */
export const opened = new Promise<void>((resolve) => {
	open = resolve;
});

/**
 * Covers the page until the film can play without stopping, and every picture
 * and the lettering have arrived. The band only shows when that takes over 1.5
 * seconds, and closes as they do. Then it unrolls into the film's frame, and
 * slides off a film that is already playing.
 */
export function Loader({ onDone }: { onDone: () => void }) {
	const rootRef = useRef<HTMLDivElement>(null);

	useMotion((reduced) => {
		const root = rootRef.current;
		const canvas = root?.querySelector("canvas");
		const context = canvas?.getContext("2d");
		const wait = root?.querySelector("[data-wait]");
		const cover = root?.querySelector("[data-cover]");
		const label = root?.querySelector("p");
		const nav = document.querySelector("nav");
		const video = document.querySelector<HTMLVideoElement>("#home video");
		if (
			!root ||
			!canvas ||
			!context ||
			!wait ||
			!cover ||
			!label ||
			!nav ||
			!video
		)
			return;

		const band = { wind: 0, bend: 1 };
		const draw = (time: number) => {
			const { clientWidth: width, clientHeight: height } = canvas;
			const ratio = pixelRatio();
			const across = Math.round(width * ratio);
			const down = Math.round(height * ratio);
			if (canvas.width !== across) canvas.width = across;
			if (canvas.height !== down) canvas.height = down;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			drawBand(
				context,
				{
					...band,
					time: reduced ? 0 : time,
					x: width / 2,
					y: height / 2,
					scale: Math.min(width * 0.36, height * 0.33) / 290,
					tilt: -0.5,
					roll: 0.3,
					flat: cover.getBoundingClientRect(),
				},
				{ front: BONE, back: SHADE },
			);
		};
		gsap.ticker.add(draw);

		let stopped = false;
		/** Winds the band to `wind`, from 0 to 1, with the number beside it. */
		const progress = (wind: number, onComplete?: () => void) => {
			if (stopped) return;
			gsap.to(band, {
				wind,
				duration: 0.8,
				overwrite: true,
				onUpdate() {
					label.textContent = `${Math.round(band.wind * 100)}%`;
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
		const film = until(
			() =>
				reduced ||
				filmSettled() ||
				// The rest arrives while it plays.
				video.readyState === video.HAVE_ENOUGH_DATA,
		);
		const everything = Promise.all([
			film,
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
			// Without a band, or away from the start, nothing can become the film.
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
				.to(band, { bend: 0, duration: 0.9, ease: "none" }, 0)
				.to(band, { wind: 0.5, duration: 0.5, ease: easeInOut }, 0)
				.to(label, { opacity: 0, duration: 0.25 }, 0.3)
				.to(
					root.querySelectorAll("[data-letter]"),
					{ y: 0, duration: 0.57, stagger: 0.03, ease: "power2.out" },
					0.63,
				)
				// The band lies flat: from here on the cover takes its place.
				.set(cover, { visibility: "visible" }, 0.9)
				.set(canvas, { visibility: "hidden" }, 0.9)
				.set(root, { backgroundColor: "transparent" }, 0.9)
				.to(cover, { scaleX: 0, duration: 0.6, ease: "power2.inOut" }, 0.9)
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
			// Whatever arrives from now on no longer moves the band.
			stopped = true;
		});

		return () => {
			stopped = true;
			video.onprogress = null;
			gsap.killTweensOf(band);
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
			{/* Exactly over the film's frame. Its shadow hides the rest of the page. */}
			<div
				className={cn(filmFrame, "shadow-[0_0_0_200vmax_var(--color-brown)]")}
			>
				<div
					data-cover
					className="invisible absolute inset-0 origin-right bg-bone"
				/>
			</div>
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
