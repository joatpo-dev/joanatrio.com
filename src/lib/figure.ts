import type { Screen } from "@/lib/layout";
import { clamp, easeInOut, mix } from "@/lib/math";
import { pixelRatio } from "@/lib/webgl";

type Point = [x: number, y: number];
/** A slice of the band: its upper and lower edge. */
type Slice = { top: Point; bottom: Point };

/** `--color-bone` from app.css. */
const BONE = "#f4efe6";
/** The figure's black, which continues below the picture. */
const INK = "rgb(10 9 8)";

// Everything below is in the figure's own units.
const PICTURE = { x: 560, y: 200, width: 800, height: 1095 };
/** The body below the picture, down to the end of any screen. */
const BODY = { x: 597, y: 1293, width: 735, height: 900 };
/** The band: a ring around the eyes, seen from slightly below. */
const BAND = {
	x: 905,
	y: 546,
	radius: 290,
	height: 120,
	tilt: 0.37,
	roll: 0.53,
};
const EYE = 4200;
/** Slices around the ring. The first half passes in front of the face. */
const SLICES = 180;

export type FigureState = {
	/** In seconds. Waves run along the band. */
	time: number;
	/** Top and bottom, in pixels, of the bar that the band is made from. */
	bar: Point;
	/** 0 is the flat bar across the screen, 1 the band around the eyes. */
	bend: number;
	/** How far the band has closed: 0.5 is the half in front, 1 the whole ring. */
	wind: number;
	/** How visible the figure is. The band always shows. */
	presence: number;
	/** Where the pointer is, from -1 to 1. */
	look: Point;
};

/** The footer's character, and the bar from the links that becomes its band. */
export class Figure {
	#canvas: HTMLCanvasElement;
	#context: CanvasRenderingContext2D | null;
	#picture = new Image();
	#width = 0;
	#height = 0;
	#scale = 1;
	#left = 0;
	#top = 0;

	constructor(canvas: HTMLCanvasElement, onLoad: () => void) {
		this.#canvas = canvas;
		this.#context = canvas.getContext("2d");
		this.#picture.fetchPriority = "low";
		this.#picture.onload = onLoad;
		this.#picture.src = "/art/figure.webp";
	}

	layout({ width, height, stacked }: Screen) {
		this.#width = width;
		this.#height = height;
		this.#scale = stacked ? width / 735 : height / 1015;
		this.#left = width / 2 - (stacked ? 960 : 940) * this.#scale;
		this.#top = height * (stacked ? 0.25 : 0.12) - 225 * this.#scale;
		const ratio = pixelRatio();
		this.#canvas.width = Math.round(width * ratio);
		this.#canvas.height = Math.round(height * ratio);
	}

	draw({
		time,
		bar: [barTop, barBottom],
		bend,
		wind,
		presence,
		look: [lookX, lookY],
	}: FigureState) {
		const context = this.#context;
		if (!context) return;
		const ratio = pixelRatio();
		const left = this.#left + lookX * this.#width * 0.006;
		const top = this.#top + lookY * this.#height * 0.006;
		const scale = this.#scale;

		const half = SLICES / 2;
		const tilt = BAND.tilt - lookY * 0.08;
		const roll = BAND.roll + lookX * 0.06;
		const [cosTilt, sinTilt] = [Math.cos(tilt), Math.sin(tilt)];
		const [cosRoll, sinRoll] = [Math.cos(roll), Math.sin(roll)];
		/** The band around the eyes, slice by slice. Time moves its waves along. */
		const slices = Array.from({ length: SLICES + 1 }, (_, index): Slice => {
			const angle = (index / SLICES) * Math.PI * 2;
			const along = angle + time * 0.42 + 0.6;
			const wave = Math.sin(2 * along + 1) * 0.6 + Math.sin(3 * along) * 0.4;
			const height = BAND.height * (1 + wave * 0.16);
			const radius = BAND.radius * (1 + wave * 0.056);
			const middle = wave * BAND.height * 0.15;
			const depth = radius * Math.sin(angle);
			const near = 1 - depth / EYE;
			const x = radius * Math.cos(angle) * near;
			const place = (offset: number): Point => {
				const y = ((middle + offset) * cosTilt - depth * sinTilt) * near;
				return [
					(BAND.x + lookX * 6 + x * cosRoll - y * sinRoll) * scale + left,
					(BAND.y + lookY * 4 + x * sinRoll + y * cosRoll) * scale + top,
				];
			};
			const upper = place(-height / 2);
			const lower = place(height / 2);
			if (bend === 1 || index > half) return { top: upper, bottom: lower };

			// The front half starts as the flat bar. It runs from right to left, and
			// the bar reaches past both edges.
			const across = index / half;
			const start = mix(this.#width + 30, -30, across);
			// The middle leaves first, which arches the bar.
			const late = 0.16 * (across * 2 - 1) ** 2;
			const amount = easeInOut(easeInOut(clamp(bend * 1.16 - late)));
			return {
				top: [mix(start, upper[0], amount), mix(barTop, upper[1], amount)],
				bottom: [
					mix(start, lower[0], amount),
					mix(barBottom, lower[1], amount),
				],
			};
		});

		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		context.clearRect(0, 0, this.#width, this.#height);
		const end = Math.round(wind * SLICES);
		fill(context, slices.slice(half, end + 1));
		if (presence > 0 && this.#picture.naturalWidth) {
			context.save();
			context.globalAlpha = presence;
			context.translate(left, top);
			context.scale(scale, scale);
			context.imageSmoothingQuality = "high";
			context.drawImage(
				this.#picture,
				PICTURE.x,
				PICTURE.y,
				PICTURE.width,
				PICTURE.height,
			);
			context.fillStyle = INK;
			context.fillRect(BODY.x, BODY.y, BODY.width, BODY.height);
			context.restore();
		}
		fill(context, slices.slice(0, Math.min(half, end) + 1));
	}

	dispose() {
		this.#picture.onload = null;
	}
}

function fill(context: CanvasRenderingContext2D, slices: Slice[]) {
	if (slices.length < 2) return;
	context.beginPath();
	for (const { top } of slices) context.lineTo(...top);
	for (const { bottom } of slices.toReversed()) context.lineTo(...bottom);
	context.closePath();
	context.fillStyle = BONE;
	context.fill();
}
