/** The two lines of the footer. */
export const phrase = ["Build it.", "Document it."] as const;

// Inter Bold in capitals at this spacing, in em. Constants, because Safari can't
// measure where the ink is.
const SPACING = -0.055;
export const CAPITAL = 0.727;
/** The space before a B or a D. */
export const START = 0.0657;
const ENDS = [3.9252, 6.7316] as const;
/** The width of each line, in heights of a capital. */
export const widths = ENDS.map((end) => (end - START) / CAPITAL);

/** The height of a capital in the picture, in pixels, and the space around each line. */
const SIZE = 200;
const PAD = 32;

/**
 * Squared distances to the nearest zero, in place, and which one that is
 * (Felzenszwalb and Huttenlocher).
 */
function spread(grid: Float32Array, width: number, height: number) {
	const most = Math.max(width, height);
	const line = new Float64Array(most);
	const owners = new Int32Array(most);
	const from = new Uint16Array(most);
	const until = new Float64Array(most + 1);
	const nearest = Int32Array.from(grid, (_, i) => i);
	const run = (start: number, step: number, length: number) => {
		let k = 0;
		until[0] = -1e20;
		until[1] = 1e20;
		from[0] = 0;
		for (let q = 0; q < length; q++) {
			line[q] = grid[start + q * step] as number;
			owners[q] = nearest[start + q * step] as number;
		}
		for (let q = 1; q < length; q++) {
			const value = line[q] as number;
			let at = 0;
			do {
				const r = from[k] as number;
				at = (value - (line[r] as number) + q * q - r * r) / (q - r) / 2;
			} while (at <= (until[k] as number) && --k > -1);
			from[++k] = q;
			until[k] = at;
			until[k + 1] = 1e20;
		}
		k = 0;
		for (let q = 0; q < length; q++) {
			while ((until[k + 1] as number) < q) k++;
			const r = from[k] as number;
			grid[start + q * step] = (line[r] as number) + (q - r) ** 2;
			nearest[start + q * step] = owners[r] as number;
		}
	};
	for (let x = 0; x < width; x++) run(x, width, height);
	for (let y = 0; y < height; y++) run(y * width, 1, width);
	return nearest;
}

/**
 * The lines as a picture of distances to their outline, negative inside, in heights
 * of a capital. It is the same for every screen, so it is made once.
 */
export function drawPhrase() {
	const row = SIZE + PAD * 2;
	const width = Math.ceil(Math.max(...widths) * SIZE) + PAD * 2;
	const height = row * phrase.length;
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) return null;
	const em = SIZE / CAPITAL;
	context.font = `700 ${em}px "Inter Variable"`;
	context.letterSpacing = `${SPACING * em}px`;
	phrase.forEach((line, i) => {
		const text = line.toUpperCase();
		context.fillText(text, PAD - START * em, row * i + PAD + SIZE);
	});
	const { data } = context.getImageData(0, 0, width, height);
	/** From 1, inside a letter, to 0. */
	const cover = new Float32Array(width * height);
	for (let i = 0; i < cover.length; i++)
		cover[i] = (data[i * 4 + 3] as number) / 255;
	// The outline passes through the pixels that are partly covered, and between a
	// covered one and an empty one.
	const field = cover.map((own, i) => {
		const edge =
			own === 1
				? !cover[i - 1] ||
					!cover[i + 1] ||
					!cover[i - width] ||
					!cover[i + width]
				: own > 0;
		return edge ? 0 : 1e20;
	});
	const nearest = spread(field, width, height);
	const beside = [
		-1,
		1,
		-width,
		width,
		-width - 1,
		1 - width,
		width - 1,
		width + 1,
	];
	const distances = new Float32Array(field.length);
	for (let i = 0; i < field.length; i++) {
		const side = (cover[i] as number) > 0.5 ? -1 : 1;
		// The nearest of them also says where in it the outline is.
		const past = (at: number) => side * (0.5 - (cover[at] as number));
		let least = Math.sqrt(field[i] as number) + past(nearest[i] as number);
		// On a slanted side a neighbour's may be nearer.
		if ((field[i] as number) < 40)
			for (const step of beside) {
				const at = nearest[i + step] as number;
				const x = (at % width) - (i % width);
				const y = Math.trunc(at / width) - Math.trunc(i / width);
				least = Math.min(least, Math.sqrt(x * x + y * y) + past(at));
			}
		distances[i] = (side * least) / SIZE;
	}
	/** Where each line is: left, baseline, and the size of one height, from 0 to 1. */
	const cells = phrase.map((_, i) => [
		PAD / width,
		(row * i + PAD + SIZE) / height,
		SIZE / width,
		-SIZE / height,
	]);
	return { field: distances, width, height, cells };
}
