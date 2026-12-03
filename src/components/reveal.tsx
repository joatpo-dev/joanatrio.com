import { useRef } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { duration, ease, gsap, useGSAP } from "@/lib/motion";

/**
 * Fades and lifts its children into place the first time they scroll into
 * view. With reduced motion they only fade.
 */
export function Reveal({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const reduced = useReducedMotion();

	useGSAP(
		() => {
			if (!ref.current) return;
			gsap.from(ref.current.children, {
				y: reduced ? 0 : 48,
				opacity: 0,
				duration: duration.page,
				ease,
				stagger: 0.08,
				scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
			});
		},
		{ scope: ref, dependencies: [reduced], revertOnUpdate: true },
	);

	return (
		<div ref={ref} className={className}>
			{children}
		</div>
	);
}
