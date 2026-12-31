import { useRef } from "react";
import { useMotion } from "@/hooks/use-motion";
import { gsap } from "@/lib/gsap";
import { measureScreen } from "@/lib/layout";
import { MarkStone } from "@/lib/mark-stone";
import { easeInOut } from "@/lib/math";
import { phrase } from "@/lib/phrase";
import { networks } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
	EXIT,
	followScroll,
	LINKS_START,
	WRAP,
	WRAP_START,
} from "./-index.timeline";

/** Below the top row. The last row also fills what a phone's address bar can cover. */
const rows =
	"absolute inset-x-0 top-header bottom-(--spacing-bar) grid auto-rows-fr";
const row = "last:-mb-(--spacing-bar) last:pb-(--spacing-bar)";
/** The line above a link, which draws from the left. */
const rule =
	"relative before:absolute before:inset-x-0 before:top-0 before:h-px before:origin-left before:scale-x-[var(--line,1)] before:bg-hair";
const content =
	"flex h-full items-center justify-between gap-6 px-gutter stacked:flex-col stacked:items-start stacked:justify-center stacked:gap-1";
/**
 * Chrome draws letters over 256 device pixels as raw shapes, with coarser edges and,
 * rarely, a stray line. The cap keeps them below that on a large 1x monitor.
 */
const networkName =
	"title stacked:text-[min(19vw,11lvh)] text-[min(11vw,20lvh,255px)]";

/**
 * The space Inter leaves before the first letter of each name. Without it, all of them
 * start on the margin. Constants, because Safari can't measure it.
 */
const indents = ["-0.024em", "-0.067em", "-0.047em"];

/** The bar starts to slide in, as a part of the links' arrival. */
const BAR_IN = 0.66;

/**
 * The links, and the footer they turn into. One bone bar marks a link, and only
 * the pointer or the focus moves it. When the page scrolls on it draws together into
 * the square of the site's mark, opens, turns to stone, and the ring winds through it,
 * in front of a wall with the phrase cut into it. The top row above both is the nav's.
 */
export function Ending() {
	const rootRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const linksRef = useRef<HTMLUListElement>(null);
	const litRef = useRef<HTMLDivElement>(null);

	useMotion((reduced) => {
		const root = rootRef.current;
		const canvas = canvasRef.current;
		const links = linksRef.current;
		const lit = litRef.current;
		if (!root || !canvas || !links || !lit) return;

		const items = [...links.children] as HTMLElement[];
		/** Names and handles, in the page's colours and in the bar's. */
		const texts = gsap.utils.toArray<HTMLElement>("[data-row]");
		const names = texts.filter((text) => "name" in text.dataset);
		const lines = gsap.utils.toArray<HTMLElement>("[data-line]");
		const rowOf = (text: HTMLElement) => Number(text.dataset.row);

		let screen = measureScreen();
		let edges: { top: number; bottom: number }[] = [];
		/** The row that has the bar: the last one pointed at or focused. */
		let picked = 0;
		/** The pointer's height on the screen, or null without one, as on phones. */
		let pointer: number | null = null;
		/** The bar has left the links, and belongs to the footer. */
		let wrapped = false;
		let stale = true;
		const redraw = () => {
			stale = true;
		};
		let mark = new MarkStone(canvas, redraw);
		canvas.hidden = !mark.works;
		/** The words are cut into the wall. Without a wall, the text itself shows. */
		const written = { opacity: mark.works ? 0 : 1 };
		const bar = { top: 0, bottom: 0 };
		const look = { x: 0, y: 0 };
		const pose = reduced
			? { fold: 1, open: 1, wind: 1, light: 1 }
			: { fold: 0, open: 0, wind: 0, light: 0 };

		// Both run from 0 to 1. Everything is out of sight until the links arrive,
		// so that is where each part takes its first position.
		const arrive = gsap.timeline({ defaults: { ease: easeInOut } });
		const wrap = gsap.timeline({ defaults: { ease: easeInOut } });
		if (reduced) {
			// The links fade in and out, then the finished footer fades in.
			const rows = [links, lit];
			const fade = { duration: 0.25, ease: "none" };
			arrive
				.set([...rows, "[data-footer]"], { autoAlpha: 0 }, 0)
				.set(lines, written, 0)
				.to(rows, { autoAlpha: 1, ...fade, duration: 0.35 }, 0.5);
			wrap
				.to(rows, { autoAlpha: 0, ...fade }, 0.2)
				.to("[data-footer]", { autoAlpha: 1, ...fade }, 0.45);
		} else {
			/** One link after another. */
			const stagger = (index: number) => (index % items.length) * 0.07;
			const ease = "power2.out";
			// Cut off where it stands in the end, so it rises from behind an edge.
			const sunk = { yPercent: 110, clipPath: "inset(-10% -10% 100%)" };
			const risen = { yPercent: 0, clipPath: "inset(-10% -10% -10%)" };
			arrive
				.set(canvas, { visibility: "hidden" }, 0)
				.set(items, { "--line": 0 }, 0)
				.set(names, sunk, 0)
				.set(lit, { "--bar-right": "100%" }, 0)
				.to(items, { "--line": 1, duration: 0.42, stagger }, 0.24)
				.to(names, { ...risen, duration: 0.4, ease, stagger }, 0.34)
				.to(lit, { "--bar-right": "0%", duration: 0.34 }, BAR_IN);
			wrap
				// From here on the bar itself is drawn on the canvas, where it can bend.
				.set(lit, mark.works ? { backgroundColor: "transparent" } : {}, 0)
				.set(canvas, { visibility: "visible" }, 0)
				.to([links, lit], { autoAlpha: 0, duration: 0.14 }, 0)
				.to(
					texts,
					{ yPercent: (_, text) => (rowOf(text) - 5) * 12, duration: 0.14 },
					0,
				)
				.to(pose, { fold: 1, duration: 0.46 }, 0.04)
				.to(pose, { open: 1, duration: 0.4 }, 0.12)
				.to(pose, { light: 1, duration: 0.48 }, 0.2)
				.to(pose, { wind: 1, duration: 0.4 }, 0.46)
				.to("[data-dawn]", { opacity: 1, duration: 0.4 }, 0.16)
				.to(lines, { ...written, duration: 0.3 }, 0.6);
		}
		const timeline = gsap
			.timeline()
			.set(root, { visibility: "visible" }, LINKS_START)
			.add(arrive.timeScale(1 / EXIT), LINKS_START)
			// Done just before the page ends, whatever its height rounds to.
			.add(wrap.timeScale(1 / (WRAP - 0.02)), WRAP_START);

		const render = (time: number) => {
			stale = false;
			const sway = reduced ? 0 : time;
			mark.draw({
				...pose,
				bar: [bar.top, bar.bottom],
				turn: -10 + 3 * Math.sin(sway * 0.42) + 8 * look.x,
				tilt: -7 + 2 * Math.sin(sway * 0.31) + 3 * look.y,
				look,
				time: sway,
			});
		};

		/** Gives the bar to a row. It slides there once it has come in. */
		const pick = (row: number, still = arrive.time() <= BAR_IN) => {
			picked = row;
			const duration = still || reduced ? 0 : 0.45;
			const slide = { duration, overwrite: "auto" } as const;
			gsap.to(bar, {
				...edges[row],
				...slide,
				onUpdate() {
					const bottom = screen.height - bar.bottom;
					lit.style.setProperty("--bar-top", `${bar.top}px`);
					lit.style.setProperty("--bar-bottom", `${bottom}px`);
					redraw();
				},
			});
		};
		/** The row at the pointer's height, which often rests there before the spiral has cleared it. */
		const pointedRow = () => {
			const y = pointer ?? -1;
			return edges.findIndex(({ top, bottom }) => y >= top && y < bottom);
		};
		const followPointer = () => {
			const row = pointedRow();
			if (row >= 0 && row !== picked && !wrapped) pick(row);
		};

		followScroll(timeline, {
			onUpdate() {
				const y = timeline.time();
				const left = wrapped;
				wrapped = y > WRAP_START;
				if (y < LINKS_START) pick(Math.max(0, pointedRow()));
				// Back on the links: the pointer may have moved on meanwhile.
				if (left && !wrapped) followPointer();
				redraw();
			},
			onRefresh() {
				screen = measureScreen();
				mark.layout(screen, lines);
				edges = items.map(({ offsetTop, offsetHeight }) => {
					const top = links.offsetTop + offsetTop;
					return { top, bottom: top + offsetHeight };
				});
				pick(picked, true);
				if (wrapped) render(gsap.ticker.time);
			},
		});

		let drawn = 0;
		const draw = (time: number, delta: number) => {
			if (!wrapped || (reduced && !stale)) return;
			// The stone never quite rests. On its own it moves so slowly that half
			// the frames are enough.
			if (time - drawn < (stale ? 1 / 100 : 1 / 32)) return;
			drawn = time;
			mark.keepUp(delta);
			render(time);
		};
		gsap.ticker.add(draw);

		const lean = (x: number, y: number) => {
			if (reduced) return;
			gsap.to(look, { x, y, duration: 1, overwrite: true, onUpdate: redraw });
		};
		const listeners = new AbortController();
		const { signal } = listeners;
		// Phones drop the drawings of pages in the background.
		canvas.addEventListener(
			"webglcontextlost",
			(event) => event.preventDefault(),
			{ signal },
		);
		canvas.addEventListener(
			"webglcontextrestored",
			() => {
				mark = new MarkStone(canvas, redraw);
				mark.layout(screen, lines);
				redraw();
			},
			{ signal },
		);
		items.forEach((item, row) => {
			item.addEventListener("click", () => pick(row), { signal });
			item.addEventListener(
				"focusin",
				() => item.querySelector(":focus-visible") && pick(row),
				{ signal },
			);
		});
		addEventListener(
			"pointermove",
			({ clientX, clientY, pointerType }) => {
				if (pointerType === "touch") return;
				pointer = clientY;
				followPointer();
				lean(
					(clientX / screen.width) * 2 - 1,
					(clientY / screen.height) * 2 - 1,
				);
			},
			{ passive: true, signal },
		);
		document.documentElement.addEventListener(
			"pointerleave",
			() => {
				pointer = null;
				lean(0, 0);
			},
			{ signal },
		);
		return () => {
			listeners.abort();
			gsap.ticker.remove(draw);
			gsap.killTweensOf([bar, look]);
		};
	}, rootRef);

	return (
		<div ref={rootRef} className="invisible absolute inset-0">
			<div
				data-dawn
				data-footer
				className="absolute inset-0 bg-taupe opacity-0"
			/>
			<h2 className="sr-only">Follow the process</h2>
			<ul ref={linksRef} className={rows}>
				{networks.map(({ name, handle, url }, index) => (
					<li key={name} className={cn(row, rule)}>
						<a
							href={url}
							target="_blank"
							rel="noopener"
							className={cn(content, "-outline-offset-8")}
						>
							<span
								data-row={index}
								data-name
								style={{ marginLeft: indents[index] }}
								className={networkName}
							>
								{name}
							</span>
							<span className="sr-only">{handle}</span>
						</a>
					</li>
				))}
			</ul>
			<div
				data-footer
				// On phones the email is a second line of the top row.
				className="pointer-events-none absolute inset-0 max-[560px]:[--spacing-header:6.5rem]"
			>
				<canvas
					ref={canvasRef}
					role="img"
					aria-label="A square and a ring, linked, in pale stone"
					className="absolute inset-0 size-full"
				/>
				{/* The end of the page moves up by the height of a phone's address bar. */}
				<div className="@container frame mt-(--spacing-bar)">
					{/* The second line fills the frame, and the first has the same size. */}
					<p className="wordmark absolute inset-0 whitespace-nowrap text-[min(15cqw,34lvh)]">
						<span
							data-line
							className="absolute top-0 left-0 -ml-[0.066em] opacity-0"
						>
							{phrase[0]}
						</span>{" "}
						<span
							data-line
							className="absolute bottom-0 left-0 -ml-[0.066em] opacity-0"
						>
							{phrase[1]}
						</span>
					</p>
				</div>
			</div>
			{/* The same rows in the bar's colours, clipped to the bar, so each letter
			    changes colour exactly at its edge. */}
			<div
				ref={litRef}
				aria-hidden
				className="pointer-events-none absolute inset-0 bg-bone text-brown [clip-path:inset(var(--bar-top)_var(--bar-right,0)_var(--bar-bottom)_0)]"
			>
				<div className={rows}>
					{networks.map(({ name, handle }, index) => (
						<div key={name} className={row}>
							<div className={content}>
								<span
									data-row={index}
									data-name
									style={{ marginLeft: indents[index] }}
									className={networkName}
								>
									{name}
								</span>
								<span data-row={index} className="font-medium text-lead">
									{handle}
								</span>
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
