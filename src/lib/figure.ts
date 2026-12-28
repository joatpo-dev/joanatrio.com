import { BONE, drawBand, type Point } from "@/lib/band";
import type { Screen } from "@/lib/layout";
import { pixelRatio } from "@/lib/webgl";

/** The figure's black, which continues below the picture. */
const INK = "rgb(10 9 8)";

// Everything below is in the figure's own units.
const PICTURE = { x: 560, y: 200, width: 800, height: 1095 };
/** The body below the picture, down to the end of any screen. */
const BODY = { x: 597, y: 1293, width: 735, height: 900 };
/** The centre of the band, at the eyes. */
const BAND = { x: 905, y: 546 };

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

		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		context.clearRect(0, 0, this.#width, this.#height);
		drawBand(
			context,
			{
				time,
				x: left + (BAND.x + lookX * 6) * scale,
				y: top + (BAND.y + lookY * 4) * scale,
				scale,
				tilt: 0.37 - lookY * 0.08,
				roll: 0.53 + lookX * 0.06,
				bend,
				flat: {
					left: -30,
					right: this.#width + 30,
					top: barTop,
					bottom: barBottom,
				},
				wind,
			},
			{ front: BONE, back: BONE },
			() => {
				if (presence === 0 || !this.#picture.naturalWidth) return;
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
			},
		);
	}

	dispose() {
		this.#picture.onload = null;
	}
}
