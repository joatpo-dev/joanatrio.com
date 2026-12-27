/** Same condition as the `stacked:` variant in app.css. */
export const stackedQuery =
	"(max-aspect-ratio: 5/6), (max-aspect-ratio: 1/1) and (max-width: 640px)";

export type Screen = {
	width: number;
	/**
	 * The screen's height with the phone's address bar hidden (100lvh), so it
	 * stays the same while the bar slides in and out.
	 */
	height: number;
	/** What the address bar covers at the bottom while it shows. */
	bar: number;
	/** Portrait layout: the spiral above the text instead of beside it. */
	stacked: boolean;
};

/** A CSS length in pixels. */
function pixels(length: string) {
	const probe = document.createElement("div");
	probe.style.cssText = `position:fixed;visibility:hidden;height:${length}`;
	document.body.append(probe);
	const { height } = probe.getBoundingClientRect();
	probe.remove();
	return height;
}

export function measureScreen(): Screen {
	const height = pixels("100lvh");
	return {
		width: document.documentElement.clientWidth,
		height,
		bar: height - pixels("100svh"),
		stacked: matchMedia(stackedQuery).matches,
	};
}
