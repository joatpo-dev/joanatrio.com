import { BONE, TAUPE } from "@/lib/colours";
import type { Screen } from "@/lib/layout";
import { mix } from "@/lib/math";
import { CAPITAL, drawPhrase, START, widths } from "@/lib/phrase";
import { createProgram, pixelRatio } from "@/lib/webgl";
import source from "./mark-stone.glsl?raw";

// Everything below is in the shader's own units.
/** The viewer's distance, and the front of the stone when it lies flat. */
const EYE = 150;
const FRONT = 2;
/** From the stone to the wall. */
const DEEP = 13;
/** From the centre to the square's and the ring's own. */
const OFFSET = 6;
/** Degrees that each part leans away from the other, so that they pass through. */
const LEAN = 20;
/** The room that both parts need, whichever way they turn. */
const SPAN = 42;
/** Half the square, and the thickness of its sides. */
const OUTER = 14;
const SIDE = 4;
/** Half the size of the lamp, and the square of its usual distance. */
const LAMP = 13;
const LAMP_AWAY = 60 ** 2 + 50 ** 2 + 48 ** 2;

/** Triangles of the mesh: `STONE_VERTEX` in the shader. */
const SQUARE_VERTICES = 4 * 5 * 16 * 6;
const RING_VERTICES = 146 * 16 * 6;
/** `GLOW_SIZE` in the shader. */
const GLOW = [48, 400] as const;
const SHADE_ROWS = 72;
/** The most pixels to draw. */
const PIXELS = 3_700_000;

/** From a CSS colour to amounts of light. */
const toLight = (hex: string) =>
	[1, 3, 5].map((at) => {
		const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});

type Pass = "SHADE" | "GLOW" | "STONE" | "WALL";
const passes: Pass[] = ["SHADE", "GLOW", "STONE", "WALL"];
type Program = {
	program: WebGLProgram;
	uniform: ReturnType<typeof createProgram>;
};
type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer };

export type MarkStoneState = {
	/** Top and bottom, in pixels, of the bar that the square is made from. */
	bar: [top: number, bottom: number];
	/** 0 is the bar across the screen, 1 the square. */
	fold: number;
	/** How far the square has opened. */
	open: number;
	/** How far the ring has closed, and the words have been cut. */
	wind: number;
	/** 0 is flat and seen from the front, 1 turned and lit. */
	light: number;
	/** In degrees, on top of the pose. */
	turn: number;
	tilt: number;
	/** The pointer, from -1 to 1. It moves the lamp and the viewer. */
	look: { x: number; y: number };
	/** In seconds. The viewer sways a little. */
	time: number;
};

/**
 * The site's mark in fine stone, in front of a wall with the phrase cut into it. It
 * starts as the flat bar of the links.
 */
export class MarkStone {
	#canvas: HTMLCanvasElement;
	#gl: WebGL2RenderingContext | null;
	#programs = new Map<Pass, Program>();
	#shade!: Target;
	#glow!: Target;
	#cut = false;
	#spots = new Float32Array(8);
	#width = 0;
	#height = 0;
	#shadeColumns = 1;
	#ratio = 0;
	/** The share of the pixels' width and height that is drawn. */
	#detail = 1;
	/** The stone's centre, in CSS pixels, and units per CSS pixel on its plane. */
	#centre = 0;
	#middle = 0;
	#fit = 1;

	/** Calls `onReady` when it can draw the words too. */
	constructor(canvas: HTMLCanvasElement, onReady: () => void) {
		this.#canvas = canvas;
		const gl = canvas.getContext("webgl2", {
			powerPreference: "high-performance",
		});
		this.#gl = gl;
		if (
			!gl?.getExtension("EXT_color_buffer_float") &&
			!gl?.getExtension("EXT_color_buffer_half_float")
		)
			return;
		try {
			for (const pass of passes) {
				const part = (name: string) =>
					`#version 300 es\n#define ${name}\n${source}`;
				const vertex = part(pass === "STONE" ? "STONE_VERTEX" : "FULL_VERTEX");
				const uniform = createProgram(gl, vertex, part(pass), []);
				const program = gl.getParameter(gl.CURRENT_PROGRAM);
				this.#programs.set(pass, { program, uniform });
			}
		} catch (error) {
			console.error(error);
			this.#programs.clear();
			return;
		}
		for (const pass of passes) {
			const uniform = this.#use(pass);
			gl.uniform3fv(uniform("bone"), toLight(BONE));
			gl.uniform3fv(uniform("page"), toLight(TAUPE));
			gl.uniform1i(uniform("shade"), 0);
			gl.uniform1i(uniform("glow"), 1);
			gl.uniform1i(uniform("words"), 2);
			gl.uniform1f(uniform("deep"), DEEP);
		}
		const target = (unit: number, wrap: number): Target => {
			const texture = this.#picture(unit, wrap);
			const buffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
			gl.framebufferTexture2D(
				gl.FRAMEBUFFER,
				gl.COLOR_ATTACHMENT0,
				gl.TEXTURE_2D,
				texture,
				0,
			);
			return { texture, buffer };
		};
		this.#shade = target(0, gl.CLAMP_TO_EDGE);
		// Its columns go around the section, so the last one meets the first.
		this.#glow = target(1, gl.REPEAT);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGBA16F,
			...GLOW,
			0,
			gl.RGBA,
			gl.HALF_FLOAT,
			null,
		);
		gl.enable(gl.CULL_FACE);
		gl.depthFunc(gl.LEQUAL);
		document.fonts.load('700 100px "Inter Variable"').then(() => {
			const picture = gl.isContextLost() ? null : drawPhrase();
			if (!picture) return;
			this.#picture(2, gl.CLAMP_TO_EDGE);
			const { width, height, field, cells } = picture;
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.R16F,
				width,
				height,
				0,
				gl.RED,
				gl.FLOAT,
				field,
			);
			gl.uniform4fv(this.#use("WALL")("cells[0]"), cells.flat());
			this.#cut = true;
			onReady();
		});
	}

	/** Makes a pass the current one. Returns where its uniforms are. */
	#use(pass: Pass) {
		const { program, uniform } = this.#programs.get(pass) as Program;
		// biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
		this.#gl?.useProgram(program);
		return uniform;
	}

	/** A texture that stays on its unit. */
	#picture(unit: number, wrap: number) {
		const gl = this.#gl as WebGL2RenderingContext;
		const texture = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		for (const [name, value] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, wrap],
			[gl.TEXTURE_WRAP_T, wrap],
		] as const)
			gl.texParameteri(gl.TEXTURE_2D, name, value);
		return texture;
	}

	get works() {
		return this.#programs.size > 0;
	}

	/** `lines` hold the phrase, each as high as its capitals. */
	layout({ width, height }: Screen, lines: HTMLElement[]) {
		const origin = this.#canvas.getBoundingClientRect();
		const places = lines.map((line) => {
			const { left, top, bottom } = line.getBoundingClientRect();
			const high = bottom - top;
			const ink = left + (START / CAPITAL) * high;
			return { left: ink - origin.left, bottom: bottom - origin.top, high };
		});
		const [first, last] = places;
		if (!first || !last) return;
		this.#width = width;
		this.#height = height;
		this.#centre = width / 2;
		this.#middle = (first.bottom + last.bottom - last.high) / 2;
		this.#fit = SPAN / Math.min(width * 0.7, height * 0.5);
		/** Units on the wall, which is further away, per CSS pixel. */
		const k = (this.#fit * (EYE + DEEP)) / EYE;
		places.forEach(({ left, bottom, high }, i) => {
			const across = high * (widths[i] ?? 0);
			this.#spots.set(
				[
					(left - this.#centre) * k,
					(this.#middle - bottom) * k,
					high * k,
					across * k,
				],
				i * 4,
			);
		});
		this.#ratio = 0;
	}

	#spent = 0;
	#frames = 0;
	/** The average before it last lowered the detail. */
	#before = 0;
	#settled = false;
	/**
	 * Draws fewer pixels below 45 frames per second, unless that doesn't help, as when
	 * a phone saves power. `delta` is the time since the last frame, in milliseconds.
	 */
	keepUp(delta: number) {
		if (this.#settled) return;
		this.#spent += delta;
		if (++this.#frames < 24) return;
		const average = this.#spent / this.#frames;
		this.#spent = this.#frames = 0;
		if (this.#before && average > this.#before * 0.92) {
			this.#detail /= 0.75;
			this.#settled = true;
		} else if (average > 22 && this.#detail > 0.45) {
			this.#before = average;
			this.#detail *= 0.75;
		} else this.#before = 0;
	}

	draw({
		bar: [top, bottom],
		fold,
		open,
		wind,
		light,
		turn,
		tilt,
		look,
		time,
	}: MarkStoneState) {
		const gl = this.#gl;
		if (!gl || !this.works || !this.#width || gl.isContextLost()) return;
		const ratio =
			this.#detail *
			Math.min(pixelRatio(), Math.sqrt(PIXELS / (this.#width * this.#height)));
		if (ratio !== this.#ratio) {
			this.#ratio = ratio;
			this.#canvas.width = Math.round(this.#width * ratio);
			this.#canvas.height = Math.round(this.#height * ratio);
			this.#shadeColumns = Math.round(
				(SHADE_ROWS * this.#width) / this.#height,
			);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.#shade.texture);
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.RGBA16F,
				this.#shadeColumns,
				SHADE_ROWS,
				0,
				gl.RGBA,
				gl.HALF_FLOAT,
				null,
			);
		}
		const { width, height } = this.#canvas;

		// A flat bar exactly over the one in the links, seen from the front.
		const scale = (this.#fit * (EYE - FRONT)) / EYE;
		const lift = (this.#middle - (top + bottom) / 2) * scale;
		const side = [
			// Wider than the screen, because its centre isn't the screen's.
			mix(((this.#width / 2) * scale + 2) * 1.08, OUTER, fold),
			mix(((bottom - top) / 2) * scale, OUTER, fold),
		] as const;
		const pose = new DOMMatrix()
			.rotateAxisAngle(1, 0, 0, light * tilt)
			.rotateAxisAngle(0, 1, 0, light * turn);
		const square = pose
			.translate(-OFFSET * fold, mix(lift, OFFSET, fold))
			.rotateAxisAngle(1, -1, 0, light * -LEAN);
		const ring = pose
			.translate(OFFSET, -OFFSET)
			.rotateAxisAngle(1, -1, 0, light * LEAN);
		// Opens as a slit, then all four sides get thinner together.
		const thick = mix(Math.min(...side) + 1, SIDE, open);

		// Beyond a lamp the wall would be dark, so on a wide screen both stand further
		// away. As they are larger too, the stone gets the same light.
		const lamps = Math.max(1, (this.#width * scale) / 100);
		// The lamp faces the centre, and is as bright there wherever it stands.
		const key = [-66 + 14 * look.x, 52 - 8 * look.y, 34] as const;
		const away = Math.hypot(...key);
		const level = Math.hypot(key[0], key[2]);
		const across = [
			(key[2] / level) * LAMP,
			0,
			(-key[0] / level) * LAMP,
		] as const;
		const to = key.map((value) => -value / away) as [number, number, number];
		const above = [
			across[1] * to[2] - across[2] * to[1],
			across[2] * to[0] - across[0] * to[2],
			across[0] * to[1] - across[1] * to[0],
		];
		const glow = [46, 43.93, 40.94].map(
			(value) => (value * away ** 2) / LAMP_AWAY,
		);

		const far = (vector: readonly number[]) =>
			vector.map((value) => value * lamps);

		const matrices = Object.entries({
			square,
			ring,
			toSquare: square.inverse(),
			toRing: ring.inverse(),
		}).map(([name, matrix]) => [name, matrix.toFloat32Array()] as const);
		for (const pass of passes) {
			const uniform = this.#use(pass);
			for (const [name, matrix] of matrices)
				gl.uniformMatrix4fv(uniform(name), false, matrix);
			gl.uniform2f(uniform("outer"), ...side);
			gl.uniform2f(uniform("hole"), side[0] - thick, side[1] - thick);
			gl.uniform1f(uniform("wound"), wind * Math.PI);
			gl.uniform1f(
				uniform("reach"),
				Math.max(29, Math.hypot(side[0], side[1] + Math.abs(lift)) + 3),
			);
			gl.uniform1f(uniform("light"), light);
			gl.uniform1f(uniform("rise"), this.#cut ? wind : 0);
			gl.uniform1f(uniform("lamps"), lamps);
			gl.uniform3fv(uniform("keyAt"), far(key));
			gl.uniform3fv(uniform("keyU"), far(across));
			gl.uniform3fv(uniform("keyV"), far(above));
			gl.uniform3fv(uniform("keyGlow"), glow);
			gl.uniform3f(
				uniform("from"),
				light * (26 * look.x + 4 * Math.sin(time * 0.23)),
				light * -16 * look.y,
				EYE,
			);
			gl.uniform2f(uniform("size"), width, height);
			gl.uniform2f(uniform("mapSize"), this.#shadeColumns, SHADE_ROWS);
			gl.uniform2f(
				uniform("centre"),
				(width * this.#centre) / this.#width,
				height * (1 - this.#middle / this.#height),
			);
			gl.uniform1f(
				uniform("fit"),
				(this.#fit * this.#height * (EYE + DEEP)) / EYE / height,
			);
			gl.uniform4fv(uniform("spots[0]"), this.#spots);
		}

		gl.disable(gl.DEPTH_TEST);
		if (light > 0) {
			// Both maps, which nothing reads while they are drawn.
			for (const [pass, { buffer, texture }, unit, size] of [
				["SHADE", this.#shade, 0, [this.#shadeColumns, SHADE_ROWS]],
				["GLOW", this.#glow, 1, GLOW],
			] as const) {
				this.#use(pass);
				gl.activeTexture(gl.TEXTURE0 + unit);
				gl.bindTexture(gl.TEXTURE_2D, null);
				gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
				gl.viewport(0, 0, size[0], size[1]);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
				gl.bindTexture(gl.TEXTURE_2D, texture);
			}
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, width, height);
		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		this.#use("STONE");
		gl.drawArrays(
			gl.TRIANGLES,
			0,
			SQUARE_VERTICES + (wind > 0 ? RING_VERTICES : 0),
		);
		if (light > 0) {
			this.#use("WALL");
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
	}
}
