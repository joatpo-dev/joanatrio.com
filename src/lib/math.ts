export const clamp = (value: number, min = 0, max = 1) =>
	Math.min(max, Math.max(min, value));

export const mix = (from: number, to: number, amount: number) =>
	from + (to - from) * amount;

export const easeInOut = (t: number) => t * t * (3 - 2 * t);
