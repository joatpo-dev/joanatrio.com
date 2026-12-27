import { useRef } from "react";
import { Letters } from "@/components/letters";
import { useMotion } from "@/hooks/use-motion";
import { Figure } from "@/lib/figure";
import { gsap } from "@/lib/gsap";
import { measureScreen } from "@/lib/layout";
import { easeInOut } from "@/lib/math";
import { networks, site } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
	EXIT,
	followScroll,
	LINKS_START,
	WRAP,
	WRAP_START,
} from "./-index.timeline";

const [first = "", last = ""] = site.name.split(" ");

/** Below the top row. The last row also fills what a phone's address bar can cover. */
const rows =
	"absolute inset-x-0 top-18 short:top-14 bottom-(--spacing-bar) grid auto-rows-fr";
const row = "last:-mb-(--spacing-bar) last:pb-(--spacing-bar)";
/** The line above a link, which draws from the left. */
const rule =
	"relative before:absolute before:inset-x-0 before:top-0 before:h-px before:origin-left before:scale-x-[var(--line,1)] before:bg-hair";
const content =
	"flex h-full items-center justify-between gap-6 px-gutter stacked:flex-col stacked:items-start stacked:justify-center stacked:gap-1";
const networkName =
	"title stacked:text-[min(19vw,11lvh)] text-[min(11vw,20lvh)]";

/** The bar starts to slide in, as a part of the links' arrival. */
const BAR_IN = 0.66;

/**
 * The links, and the footer they turn into. One bone bar marks a link, and only
 * the pointer or the focus moves it. When the page scrolls on it lifts off, bends,
 * and closes around the eyes of the footer's character, who stood there in the
 * dark. The top row above both is the nav's.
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
		const figure = new Figure(canvas, redraw);
		const bar = { top: 0, bottom: 0 };
		const look = { x: 0, y: 0 };
		const band = reduced
			? { bend: 1, wind: 1, presence: 1 }
			: { bend: 0, wind: 0.5, presence: 0 };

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
				.set("[data-letter]", { yPercent: 110 }, 0)
				.to(items, { "--line": 1, duration: 0.42, stagger }, 0.24)
				.to(names, { ...risen, duration: 0.4, ease, stagger }, 0.34)
				.to(lit, { "--bar-right": "0%", duration: 0.34 }, BAR_IN);
			const rise = { duration: 0.22, stagger: 0.012, ease };
			wrap
				// From here on the bar itself is drawn on the canvas, where it can bend.
				.set(lit, { backgroundColor: "transparent" }, 0)
				.set(canvas, { visibility: "visible" }, 0)
				.to([links, lit], { autoAlpha: 0, duration: 0.24 }, 0)
				.to(
					texts,
					{ yPercent: (_, text) => (rowOf(text) - 5) * 20, duration: 0.24 },
					0,
				)
				.to(band, { bend: 1, duration: 0.63, ease: "none" }, 0.05)
				.to(band, { presence: 1, duration: 0.34 }, 0.16)
				.to(band, { wind: 1, duration: 0.28 }, 0.62)
				.to("[data-dawn]", { opacity: 1, duration: 0.5 }, 0.18)
				.to("[data-letter]", { yPercent: 0, ...rise }, 0.64);
		}
		const timeline = gsap
			.timeline()
			.set(root, { visibility: "visible" }, LINKS_START)
			.add(arrive.timeScale(1 / EXIT), LINKS_START)
			// Done just before the page ends, whatever its height rounds to.
			.add(wrap.timeScale(1 / (WRAP - 0.02)), WRAP_START);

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
			if (reduced) return;
			// The bar pushes a name aside; its handle stays on the margin.
			const aside = screen.stacked ? 0 : screen.width * 0.012;
			gsap.to(names, {
				x: (_, text) => (rowOf(text) === row ? aside : 0),
				...slide,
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
				figure.layout(screen);
				edges = items.map(({ offsetTop, offsetHeight }) => {
					const top = links.offsetTop + offsetTop;
					return { top, bottom: top + offsetHeight };
				});
				pick(picked, true);
			},
		});

		const draw = (time: number) => {
			// The band's waves never rest.
			if (!wrapped || (reduced && !stale)) return;
			stale = false;
			figure.draw({
				...band,
				time: reduced ? 0 : time,
				bar: [bar.top, bar.bottom],
				look: [look.x, look.y],
			});
		};
		gsap.ticker.add(draw);

		const lean = (x: number, y: number) => {
			if (!reduced) gsap.to(look, { x, y, duration: 1, overwrite: true });
		};
		const listeners = new AbortController();
		const { signal } = listeners;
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
			figure.dispose();
		};
	}, rootRef);

	const word = "flex overflow-clip pt-[0.05em] pr-[0.02em] pb-[0.03em]";

	return (
		<div ref={rootRef} className="invisible absolute inset-0">
			<div
				data-dawn
				data-footer
				className="absolute inset-0 bg-taupe opacity-0"
			/>
			<canvas
				ref={canvasRef}
				data-footer
				role="img"
				aria-label="A figure in profile with a band around the eyes"
				className="absolute inset-0 size-full"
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
							<span data-row={index} data-name className={networkName}>
								{name}
							</span>
							<span className="sr-only">{handle}</span>
						</a>
					</li>
				))}
			</ul>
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
								<span data-row={index} data-name className={networkName}>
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
			<p
				data-footer
				// Sized by width so both words always fill the row; only very wide,
				// low windows cap it.
				className="wordmark pointer-events-none absolute inset-x-gutter bottom-[max(clamp(12px,2.4lvh,26px),env(safe-area-inset-bottom))] flex justify-between stacked:text-[14.8vw] text-[min(15.4vw,44lvh)] leading-[0.8]"
			>
				<span className="sr-only">{site.name}</span>
				<span aria-hidden className={word}>
					<Letters text={first} />
				</span>
				<span aria-hidden className={word}>
					<Letters text={`${last}.`} />
				</span>
			</p>
		</div>
	);
}
