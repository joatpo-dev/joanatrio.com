import { Letters } from "@/components/letters";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const [first = "", last = ""] = site.name.split(" ");
export const firstName = first;

/**
 * Joan's name on the home screen, one word in each corner. With `hidden` its
 * letters wait below their line, each word behind a mask.
 */
export function Name({ hidden }: { hidden?: boolean }) {
	const word = cn("absolute flex leading-[0.88]", hidden && "overflow-y-clip");
	const letter = cn(
		"origin-top-left will-change-transform",
		hidden && "[transform:translateY(105%)]",
	);

	return (
		<span
			aria-hidden
			className="wordmark absolute inset-0 stacked:text-[min(23vw,17lvh)] text-[min(14.5vw,25lvh)]"
		>
			<span
				className={cn(
					word,
					"short:top-14 top-[clamp(74px,10lvh,96px)] left-gutter -ml-[0.04em]",
				)}
			>
				<Letters text={first} className={letter} />
			</span>
			<span
				className={cn(
					word,
					"right-gutter bottom-[calc(var(--spacing-bar)+clamp(14px,2.4lvh,26px))]",
				)}
			>
				<Letters text={last} className={letter} />
			</span>
		</span>
	);
}
