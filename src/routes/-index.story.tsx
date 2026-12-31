import { useRef, useState } from "react";
import { Letters } from "@/components/letters";
import { useMotion } from "@/hooks/use-motion";
import { gsap } from "@/lib/gsap";
import { measureScreen } from "@/lib/layout";
import { clamp, easeInOut } from "@/lib/math";
import { Ribbon } from "@/lib/ribbon";
import { themes } from "@/lib/story";
import { Ending } from "./-index.ending";
import { opened } from "./-index.loader";
import {
	EXIT,
	followScroll,
	LINKS_START,
	STEP,
	STORY_HEIGHT,
	STORY_TOP,
} from "./-index.timeline";

const LAST = themes.length - 1;
/** How much the spiral slows around a main video: 0 not at all, 1 to a stop. */
const SLOWING = 0.6;
/** Turn per screen of scroll while the spiral arrives and leaves, in themes. */
const DRIFT = 0.27;
/** Nothing of the spiral is left. */
const GONE = LINKS_START + 0.5 * EXIT;

/**
 * The three themes on a turning spiral. At the end it fades out in place, and
 * the links and the footer come in behind it.
 */
export function Story() {
	const stageRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [current, setCurrent] = useState(-1);

	useMotion((reduced) => {
		const stage = stageRef.current;
		const canvas = canvasRef.current;
		if (!stage || !canvas) return;

		const touch = matchMedia("(pointer: coarse)").matches;
		/** `position` 1 is the second theme's main video facing the visitor. */
		const spiral = { position: -DRIFT };
		let visible = false;
		let stale = true;
		const redraw = () => {
			stale = true;
		};
		const ribbon = new Ribbon(canvas, {
			themes,
			clips: touch ? "main" : "all",
			onChange: redraw,
		});

		if (!reduced) {
			opened.then(() => ribbon.loadClips());
			const rest = GONE - (STORY_TOP + LAST * STEP);
			const turning = gsap
				.timeline({ defaults: { ease: "none" }, onUpdate: redraw })
				.to(spiral, { position: 0, duration: 1 }, STORY_TOP - 1);
			for (let theme = 1; theme <= LAST; theme++)
				turning.to(spiral, {
					position: theme,
					duration: STEP,
					// Always turning: slower around both main videos, faster in between.
					ease: (t: number) =>
						t - (SLOWING * Math.sin(2 * Math.PI * t)) / (2 * Math.PI),
				});
			turning.to(spiral, { position: LAST + DRIFT * rest, duration: rest });
			// Nothing smooths a finger's scroll, so there the spiral trails it slightly.
			// That also carries it over the pause before a checkpoint takes over.
			followScroll(turning, { scrub: touch ? 0.4 : true });
		}

		const duration = GONE - LINKS_START;
		const leaving = gsap
			.timeline({ defaults: { duration, ease: easeInOut } })
			.to(stage, { autoAlpha: 0, scale: reduced ? 1 : 0.95 }, LINKS_START);
		const follow = () => {
			const y = leaving.time();
			const nearest = clamp(Math.round((y - STORY_TOP) / STEP), 0, LAST);
			setCurrent(y < STORY_TOP - 0.45 ? -1 : nearest);
			if (reduced) spiral.position = nearest;
			visible = y > STORY_TOP - 1 && y < GONE;
			if (!visible) ribbon.play(null);
			redraw();
		};
		followScroll(leaving, {
			onUpdate: follow,
			onRefresh() {
				const slots = stage.querySelectorAll<HTMLElement>("[data-slot]");
				ribbon.layout(measureScreen(), [...slots]);
				follow();
			},
		});

		const draw = () => {
			if (!visible || !stale) return;
			stale = false;
			if (!reduced) ribbon.play(spiral.position);
			ribbon.draw(spiral.position);
		};
		gsap.ticker.add(draw);

		const listeners = new AbortController();
		const { signal } = listeners;
		// A clip the phone paused or refused starts again when the visitor comes
		// back or touches the page.
		const resume = () => {
			if (visible && !reduced && !document.hidden) ribbon.play(spiral.position);
		};
		for (const type of ["visibilitychange", "pointerup", "touchend", "keydown"])
			addEventListener(type, resume, { signal, passive: true });
		if (!reduced && matchMedia("(hover: hover)").matches) {
			stage.addEventListener(
				"pointermove",
				({ clientX, clientY }) => {
					const box = stage.getBoundingClientRect();
					const x = clientX - box.left;
					const y = clientY - box.top;
					ribbon.follow(
						(x / box.width) * 2 - 1,
						(y / box.height) * 2 - 1,
						ribbon.pick(x, y),
					);
				},
				{ signal },
			);
			stage.addEventListener("pointerleave", () => ribbon.follow(0, 0, null), {
				signal,
			});
		}
		return () => {
			listeners.abort();
			gsap.ticker.remove(draw);
			ribbon.dispose();
		};
	});

	return (
		<section
			id="story"
			aria-label="Story"
			className="relative -mt-[100lvh] overflow-clip bg-brown"
			style={{ height: `${STORY_HEIGHT * 100}lvh` }}
		>
			<div className="sticky top-0 h-lvh overflow-clip bg-brown">
				<Ending />
				<div
					ref={stageRef}
					className="absolute inset-0 overflow-clip bg-brown will-change-[transform,opacity]"
				>
					<canvas
						ref={canvasRef}
						aria-hidden
						className="absolute inset-0 size-full"
					/>
					<ol className="pointer-events-none absolute inset-0">
						{themes.map((theme, index) => {
							const state = index < current ? "past" : "coming";
							const words = theme.title.split(" ");
							return (
								<li
									key={theme.title}
									data-state={index === current ? "current" : state}
									className="theme absolute inset-y-0 stacked:right-gutter left-gutter flex stacked:w-auto w-[38vw] flex-col items-start justify-center short:pt-10 stacked:pt-18 stacked:pb-[calc(var(--spacing-bar)+clamp(14px,2.6lvh,40px))]"
								>
									{/* The spiral's place in portrait, so it and the text are centred
									    as one. Leaves about 300px, clear of the address bar. */}
									<div
										data-slot
										className="stacked:block hidden h-[min(103vw,62lvh-68px,100lvh-var(--spacing-bar)-368px)] shrink-0"
									/>
									<div className="relative isolate stacked:mt-[4lvh] w-full">
										{/* Keeps the text readable where the spiral passes behind it. */}
										<div className="theme-details absolute -inset-x-gutter -top-[4lvh] -z-10 stacked:block hidden h-lvh bg-linear-to-b from-transparent to-6% to-brown" />
										<h2 className="title -ml-[0.045em] stacked:text-[min(10.6vw,6.2lvh)] text-[min(5.6vw,12lvh)]">
											<span className="sr-only">{theme.title}</span>
											{words.map((word, nth) => (
												<span key={word} aria-hidden>
													{nth > 0 && " "}
													{/* Each word has its own mask, so a title can wrap. */}
													<span className="theme-word">
														{/* Counts on from the words before, so the title rises as one wave. */}
														<Letters
															text={word}
															from={words.slice(0, nth).join("").length}
															className="theme-letter"
														/>
													</span>
												</span>
											))}
										</h2>
										<p className="theme-details mt-[clamp(8px,1.8lvh,18px)] max-w-[18em] stacked:max-w-[24em] text-pretty font-semibold text-lead leading-[1.35]">
											{theme.text}
										</p>
										{theme.notes && (
											<ul className="theme-details mt-[clamp(12px,3.6lvh,34px)] stacked:mt-[clamp(10px,1.6lvh,24px)] w-full max-w-90 stacked:max-w-120">
												{theme.notes.map(({ label, detail }) => (
													<li
														key={label}
														className="flex items-baseline justify-between gap-3.5 border-hair border-t py-[clamp(5px,1.2lvh,11px)] font-[680] text-[clamp(1rem,1.25vw,1.1875rem)] tracking-[-0.025em]"
													>
														{label}
														<span className="text-right font-[560] text-[clamp(0.875rem,1.05vw,1rem)] tracking-[-0.01em]">
															{detail}
														</span>
													</li>
												))}
											</ul>
										)}
									</div>
								</li>
							);
						})}
					</ol>
				</div>
			</div>
			{/* The last screen of scroll, where the footer is complete. */}
			<div id="closing" className="absolute inset-x-0 bottom-0 h-lvh" />
		</section>
	);
}
