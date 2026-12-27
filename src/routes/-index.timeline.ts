// The home page's scroll, in screen heights: 1 is one screen of scroll. The
// sections, the nav and the checkpoints all read from here.

import { ScrollTrigger } from "@/lib/gsap";
import { themes } from "@/lib/story";

const LAST = themes.length - 1;

/** Scroll until the name stands in the centre of the full-screen film. */
export const MEET = 1.15;
/** Scroll per theme. */
export const STEP = 1.5;
/** Rest on the last theme before the spiral leaves. */
const HOLD = 0.15;
/** The spiral fades out and the links come in. */
export const EXIT = 1.15;
/** The links rest before the bar sets off. */
const REST = 0.08;
/** The bar leaves the links and becomes the band; the footer appears. */
export const WRAP = 1.6;

/** Heights of the sections. The story starts one screen early, to cover the film. */
export const FILM_HEIGHT = 3.45;
export const STORY_HEIGHT = 1 + LAST * STEP + HOLD + EXIT + REST + WRAP;

/** The first theme's main video faces the visitor. */
export const STORY_TOP = FILM_HEIGHT - 1;
/** The last scroll position. */
export const END = STORY_TOP + STORY_HEIGHT - 1;

/** The spiral starts to give way to the links. */
export const LINKS_START = STORY_TOP + LAST * STEP + HOLD;
/** Where scrolling rests on the links, just after they are uncovered. */
export const LINKS_STOP = LINKS_START + EXIT + 0.02;
/** The bar sets off for the footer. */
export const WRAP_START = END - WRAP;

/** Where scrolling comes to rest: the start, the centred name, each main video, the links, the end. */
export const checkpoints = [
	0,
	MEET + 0.01,
	...themes.map((_, index) => STORY_TOP + index * STEP),
	LINKS_STOP,
	END,
];

/** Ties a timeline to the page's scroll: one second of it is one screen. */
export function followScroll(
	timeline: gsap.core.Timeline,
	vars?: ScrollTrigger.Vars,
) {
	// Makes the timeline as long as the page.
	timeline.set({}, {}, END);
	return ScrollTrigger.create({
		animation: timeline,
		start: 0,
		end: "max",
		scrub: true,
		invalidateOnRefresh: true,
		...vars,
	});
}
