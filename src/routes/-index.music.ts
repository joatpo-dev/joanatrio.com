import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { clamp } from "@/lib/math";
import { END, LINKS_START, STORY_TOP } from "./-index.timeline";

/** Where the loop starts in the file, and its length, in seconds. The file goes round. */
const LEAD = 0.1;
const LOOP = 64;
/** Scroll over which the music comes in before the first theme, and leaves after the last. */
const FADE = 0.6;

/**
 * Quiet music behind the story, and only there. Most browsers keep a page silent
 * until the visitor's first click, tap or key press, wherever it is.
 */
export function useMusic() {
	useGSAP(() => {
		const context = new AudioContext();
		const volume = context.createGain();
		volume.gain.value = 0;
		volume.connect(context.destination);

		let level = 0;
		let rest: ReturnType<typeof setTimeout>;
		const setLevel = (value: number) => {
			level = value;
			volume.gain.setTargetAtTime(level, context.currentTime, 0.1);
			clearTimeout(rest);
			if (level > 0) context.resume();
			// Goes on from here when the visitor comes back.
			else rest = setTimeout(() => context.suspend(), 500);
		};
		const follow = ({ progress }: ScrollTrigger) => {
			const y = progress * END;
			setLevel(
				document.hidden
					? 0
					: clamp(
							Math.min(
								1 + (y - STORY_TOP) / FADE,
								1 - (y - LINKS_START) / FADE,
							),
						),
			);
		};
		const trigger = ScrollTrigger.create({
			start: 0,
			end: "max",
			onUpdate: follow,
			onRefresh: follow,
		});

		const listeners = new AbortController();
		const { signal } = listeners;
		document.addEventListener("visibilitychange", () => follow(trigger), {
			signal,
		});
		const unlock = () => {
			context.resume();
			follow(trigger);
		};
		for (const type of ["pointerdown", "pointerup", "touchend", "keydown"])
			addEventListener(type, unlock, { signal, passive: true });

		// Loads once the browser lets it play.
		context.addEventListener(
			"statechange",
			() => {
				fetch("/audio/story.m4a", { signal })
					.then((response) => response.arrayBuffer())
					.then((file) => context.decodeAudioData(file))
					.then((buffer) => {
						const source = new AudioBufferSourceNode(context, {
							buffer,
							loop: true,
							loopStart: LEAD,
							loopEnd: LEAD + LOOP,
						});
						source.connect(volume);
						source.start(0, LEAD);
					})
					// The story also works in silence.
					.catch(() => {});
			},
			{ once: true, signal },
		);

		return () => {
			listeners.abort();
			clearTimeout(rest);
			context.close();
		};
	});
}
