import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
	const media = matchMedia(query);
	media.addEventListener("change", onChange);
	return () => media.removeEventListener("change", onChange);
}

const getSnapshot = () => matchMedia(query).matches;

/**
 * The visitor's OS "reduce motion" setting, live. Use it in effects only, never
 * to render: the server can't know it and assumes motion, while hydration
 * already reads the real value, so no animation starts for visitors who opted out.
 */
export function useReducedMotion() {
	return useSyncExternalStore(subscribe, getSnapshot, () =>
		typeof window === "undefined" ? false : getSnapshot(),
	);
}
