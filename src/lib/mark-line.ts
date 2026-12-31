import { BONE, BROWN } from "@/lib/colours";
import { clamp, mix } from "@/lib/math";

type Box = { left: number; right: number; top: number; bottom: number };

// In the units of the site's icon: both parts are 24 wide, 6 from its centre.
const HALF = 12;
const OFFSET = 6;
const LINE = 4;
/** What stays free on both sides of the part that passes over. */
const GAP = 2;

export type MarkLineState = {
	/** First the square, up to 0.5, then the ring. */
	drawn: number;
	/** At 1 the square is the edge of `frame`, with the ring in its middle. */
	grow: number;
	/** At 1 the ring has opened past the corners of `frame`. */
	open: number;
	/** How far the page shows through the ring. */
	clear: number;
	/** Thickness of the line. 1 is the icon's. */
	line: number;
};

/** The site's mark as a line, on a cover over the whole page. */
export function drawMarkLine(
	context: CanvasRenderingContext2D,
	{ drawn, grow, open, clear, line }: MarkLineState,
	{ width, height, frame }: { width: number; height: number; frame: Box },
) {
	const scale = Math.min(width * 0.46, height * 0.34) / 40;
	const thick = LINE * scale * line;
	/** From the centre of the page to the middle of the line. */
	const near = (OFFSET + HALF) * scale;
	const far = (HALF - OFFSET) * scale;
	const box = {
		left: mix(width / 2 - near, frame.left + thick / 2, grow),
		right: mix(width / 2 + far, frame.right - thick / 2, grow),
		top: mix(height / 2 - near, frame.top + thick / 2, grow),
		bottom: mix(height / 2 + far, frame.bottom - thick / 2, grow),
	};
	const wide = box.right - box.left;
	const high = box.bottom - box.top;
	const x = width / 2 + OFFSET * scale * (1 - grow);
	const y = height / 2 + OFFSET * scale * (1 - grow);
	const corner = Math.hypot(wide, high) / 2 + thick;
	const radius = mix(HALF * scale, corner, open);

	/** Fills everything outside a shape. */
	const fillAround = (shape: () => void) => {
		context.beginPath();
		context.rect(0, 0, width, height);
		shape();
		context.fill("evenodd");
	};
	const frameShape = () => context.rect(box.left, box.top, wide, high);
	const stroke = (path: () => void, thickness = thick) => {
		context.beginPath();
		path();
		context.lineWidth = thickness;
		context.stroke();
	};
	/** Rubs out what is under a piece of line, and a gap on both sides of it. */
	const clearUnder = (path: () => void) => {
		context.globalCompositeOperation = "destination-out";
		stroke(path, thick + gap * 2);
		context.globalCompositeOperation = "source-over";
	};
	// The gaps close as the two come apart. Under a pixel or so they would be hairlines.
	const room = GAP * scale * clamp(1 - grow * 12);
	const gap = room < 1.5 ? 0 : room;
	/** Half the length of the pieces where they cross. */
	const reach = LINE * scale * 1.3;

	// Starts where it passes under the square's lower side, and winds through it.
	const end = Math.PI + clamp(drawn * 2 - 1) * 2 * Math.PI;
	const ring = (from = Math.PI, to = end) =>
		context.arc(x, y, radius, Math.max(from, Math.PI), Math.min(to, end));
	/** Starts where the ring passes over it, and goes up and around. */
	const square = () => {
		context.moveTo(box.right, box.top + high / 2);
		context.lineTo(box.right, box.top);
		context.lineTo(box.left, box.top);
		context.lineTo(box.left, box.bottom);
		context.lineTo(box.right, box.bottom);
		context.closePath();
	};

	context.clearRect(0, 0, width, height);
	context.strokeStyle = BONE;
	if (thick > 0 && drawn > 0.5) {
		stroke(ring);
		if (open > 0) {
			context.globalCompositeOperation = "destination-out";
			fillAround(frameShape);
			context.globalCompositeOperation = "source-over";
		}
		if (gap > 0) {
			const crossing = x - Math.sqrt(radius ** 2 - (box.bottom - y) ** 2);
			clearUnder(() => {
				context.moveTo(crossing - reach, box.bottom);
				context.lineTo(crossing + reach, box.bottom);
			});
		}
	}
	if (thick > 0 && drawn > 0) {
		const around = 2 * (wide + high);
		context.setLineDash(drawn < 0.5 ? [around * drawn * 2, around] : []);
		stroke(square);
		context.setLineDash([]);
	}
	if (thick > 0 && drawn > 0.5 && gap > 0) {
		const crossing = 2 * Math.PI - Math.acos((box.right - x) / radius);
		const angle = reach / radius;
		if (end > crossing - angle) {
			clearUnder(() => ring(crossing - angle, crossing + angle));
			// A little longer, so it joins the rest of the ring without a seam.
			stroke(() => ring(crossing - angle * 1.3, crossing + angle * 1.3));
		}
	}

	// The cover lies behind the line, with a hole where the ring and the frame overlap.
	context.save();
	context.globalCompositeOperation = "destination-over";
	context.fillStyle = BROWN;
	fillAround(frameShape);
	fillAround(() => context.arc(x, y, radius, 0, Math.PI * 2));
	context.globalAlpha = 1 - clear;
	context.fillRect(0, 0, width, height);
	context.restore();
}
