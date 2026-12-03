// First-visit intro: the loader plays once per browser session, then hands over
// to the hero. Returning and reduced-motion visitors go straight to the hero.
// `data-skip-loader` on <html> is the "skip" flag, read here and in app.css.

const visitedKey = "visited";
const introEvent = "intro";

/** Inline <head> script: sets the flag before first paint, so a skipped loader never flashes. */
export const introScript = `try {
  if (sessionStorage.getItem('${visitedKey}') || matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.documentElement.dataset.skipLoader = ''
} catch {}`;

export const loaderSkipped = () =>
	"skipLoader" in document.documentElement.dataset;

/** Skips the loader for the rest of the session. */
export function markLoaderDone() {
	try {
		sessionStorage.setItem(visitedKey, "1");
	} catch {}
	document.documentElement.dataset.skipLoader = "";
}

/** Starts the hero; the loader calls it as it lifts away. */
export const playIntro = () => window.dispatchEvent(new Event(introEvent));

/** Calls `play` when the loader hands over, or right away when it was skipped. Returns a cleanup. */
export function onIntro(play: () => void) {
	if (loaderSkipped()) {
		play();
		return;
	}
	window.addEventListener(introEvent, play, { once: true });
	return () => window.removeEventListener(introEvent, play);
}
