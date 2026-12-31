import { Letters } from "@/components/letters";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const [first = "", last = ""] = site.name.split(" ");
export const firstName = first;

/**
 * Joan's name, one word in each corner of a `frame`. With `hidden` its
 * letters wait below their line, each word behind a mask.
 */
export function Name({ hidden }: { hidden?: boolean }) {
	const word = cn(
		"absolute flex",
		// The mask leaves room for round letters, which are a little higher than the rest.
		hidden && "-my-[0.03em] overflow-y-clip py-[0.03em]",
	);
	const letter = cn(
		"origin-top-left will-change-transform",
		// Past the mask's room, or the tops of the round letters show as a thin line.
		hidden && "[transform:translateY(110%)]",
	);

	return (
		<span
			aria-hidden
			className="wordmark absolute inset-0 stacked:text-[min(23vw,17lvh)] text-[min(14.5vw,25lvh)]"
		>
			<span className={cn(word, "top-0 left-0 -ml-[0.033em]")}>
				<Letters text={first} className={letter} />
			</span>
			<span className={cn(word, "right-0 bottom-0 mr-[0.008em]")}>
				<Letters text={last} className={letter} />
			</span>
		</span>
	);
}
