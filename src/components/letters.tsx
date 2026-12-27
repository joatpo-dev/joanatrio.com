import type { CSSProperties } from "react";

// Letters animation function component to be reused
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
			className={className}
		>
			{letter}
		</span>
	));
}
