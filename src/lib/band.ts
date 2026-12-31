import { clamp, easeInOut, mix } from "@/lib/math";

/** `--color-bone` from app.css. */
export const BONE = "#f4efe6";

type Point = [x: number, y: number];
/** A slice of the band: its upper and lower edge. */
type Slice = { top: Point; bottom: Point };

const RADIUS = 290;
const HEIGHT = 120;
/** How far away the band is seen from. */
const EYE = 4200;
/** Slices around the ring. */
const SLICES = 180;

type BandState = {
	/** In seconds. Waves run along the band. */
	time: number;
	/** Centre, in pixels. */
	x: number;
	y: number;
	/** Pixels per unit. The ring is 580 units wide. */
	scale: number;
	/** Seen from below when positive, from above when negative. */
	tilt: number;
	roll: number;
	/** 1 is the ring. At 0 its front half lies flat, filling `flat`. */
	bend: number;
	flat: { left: number; right: number; top: number; bottom: number };
	/** How far it has closed: 0.5 is the half in front, 1 the whole ring. */
	wind: number;
};

/** The bone band: the half behind, then the half in front. */
export function drawBand(
	context: CanvasRenderingContext2D,
	{ time, x, y, scale, tilt, roll, bend, flat, wind }: BandState,
	colours: { front: string; back: string },
) {
	const half = SLICES / 2;
	const [cosTilt, sinTilt] = [Math.cos(tilt), Math.sin(tilt)];
	const [cosRoll, sinRoll] = [Math.cos(roll), Math.sin(roll)];
	/** How far the front half's left end has moved. The half behind hangs from it. */
	const moved: Slice = { top: [0, 0], bottom: [0, 0] };
	const slices = Array.from({ length: SLICES + 1 }, (_, index): Slice => {
		const angle = (index / SLICES) * Math.PI * 2;
		const along = angle + time * 0.42 + 0.6;
		const wave = Math.sin(2 * along + 1) * 0.6 + Math.sin(3 * along) * 0.4;
		const height = HEIGHT * (1 + wave * 0.16);
		const radius = RADIUS * (1 + wave * 0.056);
		const middle = wave * HEIGHT * 0.15;
		const depth = radius * Math.sin(angle);
		const near = 1 - depth / EYE;
		const across = radius * Math.cos(angle) * near;
		const place = (offset: number): Point => {
			const down = ((middle + offset) * cosTilt - depth * sinTilt) * near;
			return [
				x + (across * cosRoll - down * sinRoll) * scale,
				y + (across * sinRoll + down * cosRoll) * scale,
			];
		};
		const upper = place(-height / 2);
		const lower = place(height / 2);
		if (bend === 1) return { top: upper, bottom: lower };
		if (index > half)
			return {
				top: [upper[0] + moved.top[0], upper[1] + moved.top[1]],
				bottom: [lower[0] + moved.bottom[0], lower[1] + moved.bottom[1]],
			};

		// The front half runs from right to left.
		const part = index / half;
		const start = mix(flat.right, flat.left, part);
		// The middle leaves first, which arches it.
		const late = 0.16 * (part * 2 - 1) ** 2;
		const amount = easeInOut(easeInOut(clamp(bend * 1.16 - late)));
		const top: Point = [
			mix(start, upper[0], amount),
			mix(flat.top, upper[1], amount),
		];
		const bottom: Point = [
			mix(start, lower[0], amount),
			mix(flat.bottom, lower[1], amount),
		];
		if (index === half) {
			moved.top = [top[0] - upper[0], top[1] - upper[1]];
			moved.bottom = [bottom[0] - lower[0], bottom[1] - lower[1]];
		}
		return { top, bottom };
	});

	const fill = (part: Slice[], colour: string) => {
		// Seen from its edge, the end of a half would be a stray hairline.
		if (part.length < 8) return;
		context.beginPath();
		for (const { top } of part) context.lineTo(...top);
		for (const { bottom } of part.toReversed()) context.lineTo(...bottom);
		context.closePath();
		context.fillStyle = colour;
		context.fill();
	};
	const end = Math.round(wind * SLICES);
	fill(slices.slice(half, end + 1), colours.back);
	fill(slices.slice(0, Math.min(half, end) + 1), colours.front);
}
