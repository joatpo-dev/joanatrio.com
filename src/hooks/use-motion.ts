import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Sets up a component's motion once it is mounted, and again when the visitor
 * changes their OS "reduce motion" setting. GSAP undoes its own part in between;
 * `create` returns a function that undoes the rest. Selectors stay inside `scope`.
 */
export function useMotion(
	create: (reduced: boolean) => undefined | (() => void),
	scope?: RefObject<Element | null>,
) {
	useGSAP(
		() => {
			gsap.matchMedia(scope).add(
				{
					reduced: "(prefers-reduced-motion: reduce)",
					full: "(prefers-reduced-motion: no-preference)",
				},
				({ conditions }) => create(Boolean(conditions?.reduced)),
			);
		},
		{ scope },
	);
}
