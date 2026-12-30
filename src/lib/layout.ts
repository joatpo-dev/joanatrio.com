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
	/** Portrait layout: the spiral above the text instead of beside it. */
	stacked: boolean;
};

export function measureScreen(): Screen {
	const probe = document.createElement("div");
	probe.style.cssText = "position:fixed;visibility:hidden;height:100lvh";
	document.body.append(probe);
	const { height } = probe.getBoundingClientRect();
	probe.remove();
	return {
		width: document.documentElement.clientWidth,
		height,
		stacked: matchMedia(stackedQuery).matches,
	};
}
