import { useState } from "react";
import { flushSync } from "react-dom";
import { Letters } from "@/components/letters";
import { NetworkIcons } from "@/components/network-icons";
import { getLenis } from "@/components/smooth-scroll";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { END, STORY_TOP, WRAP, WRAP_START } from "./-index.timeline";

/** The film has grown to behind the top row. */
const FILM_BEHIND = 0.7;
/** The story is about to reach the top row. */
const HOME_END = STORY_TOP - 0.04;
/** The footer has cleared the top row. */
const CLOSING = WRAP_START + 0.72 * WRAP;

/**
 * Opens the start or the end like a page of its own: a short fade, with none
 * of the animations in between.
 */
function open(event: React.MouseEvent, to: "start" | "end") {
	event.preventDefault();
	const top = to === "start" ? 0 : document.documentElement.scrollHeight;
	const jump = () =>
		// The sections draw at once, so the fade never shows the one left behind.
		flushSync(() => {
			const lenis = getLenis();
			if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
			else scrollTo({ top, behavior: "instant" });
			ScrollTrigger.update();
		});
	if (document.startViewTransition) document.startViewTransition(jump);
	else jump();
}

/**
 * The top row. On the left, social icons on the home screen and Joan's name, the
 * way back to it, everywhere else. On the right, Contact. Once there, Joan's email
 * in the centre and the icons on the right.
 */
export function Nav() {
	const [home, setHome] = useState(true);
	const [end, setEnd] = useState(false);
	const [overFilm, setOverFilm] = useState(false);

	useGSAP(() => {
		const follow = ({ progress }: ScrollTrigger) => {
			const y = progress * END;
			setHome(y < HOME_END);
			setOverFilm(y > FILM_BEHIND && y < HOME_END);
			setEnd(y > CLOSING);
		};
		ScrollTrigger.create({
			start: 0,
			end: "max",
			onUpdate: follow,
			onRefresh: follow,
		});
	});

	return (
		<nav
			aria-label="Main"
			className={cn(
				"label pointer-events-none fixed inset-x-0 top-0 z-20 flex h-18 short:h-14 items-center justify-between px-gutter",
				overFilm && "drop-shadow-[0_0_9px_rgb(0_0_0/0.5)]",
			)}
		>
			<div
				className={cn(
					"pointer-events-auto absolute left-gutter transition-[opacity,translate,visibility]",
					!home && "invisible -translate-y-2.5 opacity-0",
				)}
			>
				<NetworkIcons />
			</div>
			{/* biome-ignore lint/a11y/useValidAnchor: a real in-page link; the handler only fades it. */}
			<a
				href="#home"
				onClick={(event) => open(event, "start")}
				aria-label={`${site.name}, back to the start`}
				className={cn(
					"brand group pointer-events-auto flex min-h-11 items-center leading-[1.2] transition-[opacity,translate,visibility]",
					home && "invisible translate-y-2.5 opacity-0",
				)}
			>
				<span aria-hidden className="flex overflow-clip">
					<Letters text={site.name} className="brand-letter" />
				</span>
				<span className="mb-[0.3em] ml-[0.12em] size-[0.3em] scale-0 self-end rounded-full bg-current transition-transform delay-100 group-hover:scale-100" />
			</a>
			{/* biome-ignore lint/a11y/useValidAnchor: a real in-page link; the handler only fades it. */}
			<a
				href="#closing"
				onClick={(event) => open(event, "end")}
				className={cn(
					"underline-grow pointer-events-auto flex min-h-11 items-center",
					end && "invisible",
				)}
			>
				Contact
			</a>
			<a
				href={`mailto:${site.email}`}
				className={cn(
					// Phones have no room for it between the name and the icons.
					"group pointer-events-auto absolute left-1/2 flex min-h-11 -translate-x-1/2 items-center gap-[0.45em] whitespace-nowrap transition-[opacity,translate,visibility] max-[560px]:top-[60px]",
					!end && "invisible translate-y-2.5 opacity-0",
				)}
			>
				{site.email}
				<svg
					aria-hidden="true"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					className="size-[0.6em] shrink-0 transition-transform group-hover:translate-x-[0.12em] group-hover:-translate-y-[0.12em]"
				>
					<path d="M1 19 19 1M4 1h15v15" />
				</svg>
			</a>
			<div
				className={cn(
					"pointer-events-auto absolute right-gutter -mr-[11px] transition-[opacity,translate,visibility]",
					!end && "invisible translate-y-2.5 opacity-0",
				)}
			>
				<NetworkIcons className="ml-0" />
			</div>
		</nav>
	);
}
