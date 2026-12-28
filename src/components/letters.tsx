import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Letters that move one by one. CSS draws them, so they aren't text: put the
 * words next to them in an `sr-only` element, for search engines and screen readers.
 */
export function Letters({
	text,
	from = 0,
	className,
}: {
	text: string;
	from?: number;
	className?: string;
}) {
	return [...text].map((letter, index) => (
		<span
			// biome-ignore lint/suspicious/noArrayIndexKey: letters repeat and never reorder.
			key={index}
			data-letter={letter}
			style={{ "--i": from + index } as CSSProperties}
			className={cn("before:content-[attr(data-letter)]", className)}
		/>
	));
}
