import { gsap } from "@/lib/gsap";
import type { Screen } from "@/lib/layout";
import { clamp } from "@/lib/math";
import type { Media, Theme } from "@/lib/story";
import { createProgram, pixelRatio } from "@/lib/webgl";

const VERTEX = `attribute vec3 pos; attribute vec2 uv, face;
uniform vec2 view, tilt, shift; uniform float eye, pivot;
varying vec2 vUv, vFace; varying float vZ;
void main(){
  vec3 p=pos; p.z+=pivot;
  p.yz=mat2(cos(tilt.x),sin(tilt.x),-sin(tilt.x),cos(tilt.x))*p.yz;
  p.xz=mat2(cos(tilt.y),sin(tilt.y),-sin(tilt.y),cos(tilt.y))*p.xz;
  p.z-=pivot; float d=eye-p.z, w=d/eye, n=eye*.1, f=eye*6.;
  vUv=uv; vFace=face; vZ=p.z;
  gl_Position=vec4((p.x+shift.x*w)/view.x*2.,-(p.y+shift.y*w)/view.y*2.,((f+n)/(f-n)*d-2.*f*n/(f-n))/eye,w);
}`;

// `line` draws the thin line under each band instead of a photo.
const FRAGMENT = `precision highp float;
const vec3 LINE=vec3(.435,.392,.333);
uniform sampler2D tex; uniform vec2 size; uniform vec3 bg; uniform float radius, line, fade, dim, ready;
varying vec2 vUv, vFace; varying float vZ;
void main(){
  float far=clamp(-vZ/dim,0.,1.), front=vFace.x>0.?1.:0.;
  float light=mix(.2,mix(.34,1.,smoothstep(0.,.75,vFace.x)),front)*mix(1.,.4,far)*fade*(1.-smoothstep(2.7,4.3,vFace.y));
  if(line>.5){ float a=light*.75; if(a<.02) discard; gl_FragColor=vec4(LINE*a,a); return; }
  vec2 uv=vec2(front>.5?vUv.x:1.-vUv.x,vUv.y), q=abs(vUv-.5)*size-size*.5+radius;
  float e=length(max(q,0.))-radius; if(e>0.) discard;
  vec3 c=mix(bg*.86,texture2D(tex,uv,-.4).rgb,ready);
  c=mix(c,vec3(1.),.13*smoothstep(-1.6,-.6,e));
  gl_FragColor=vec4(mix(bg,c,light),1.);
}`;

/** `--color-brown` from app.css. */
const BROWN = [33 / 255, 29 / 255, 23 / 255] as const;

// The spiral's proportions, all relative to its radius.
const SLOPE = 0.225; // how steeply the bands climb
const GAP = 0.045; // between two photos of the middle band
const SIDE = 0.54; // height of the outer bands; the middle one is 1
const WRAP = 1.24; // how much wider the outer bands wind
const FASTER = 1.4; // how much further the outer bands travel per theme
const REACH = 4.4; // how much of a band is drawn on each side of the front
const LIFT = 0.084; // how far a hovered photo comes forward

/** Theme distance from the front at which a clip starts playing. */
const PLAY_WITHIN = 0.75;

type Photo = Media & {
	band: Band;
	theme: number;
	texture: WebGLTexture | null;
	picture: HTMLImageElement;
	/** The texture holds something to show. */
	ready: boolean;
	player?: HTMLVideoElement;
	playing: boolean;
	/** The clip has a frame that isn't on the texture yet. */
	fresh: boolean;
	/** The texture shows the clip, so the photo must not replace it. */
	live: boolean;
	/** How far it has come forward, from 0 to 1. */
	lift: number;
	/** Position along the band, and size, in pixels. */
	start: number;
	bottom: number;
	width: number;
	height: number;
	range: Range | null;
};

type Band = {
	name: "above" | "middle" | "below";
	wrap: number;
	photos: Photo[];
	/** Height of the thin line. */
	line: number;
	/** Point of the band that faces the viewer at each theme. */
	stops: number[];
	/** Point that faces the viewer now. */
	now: number;
};

/** First index and count of a shape in the index buffer. */
type Range = [first: number, count: number];
type Point = [x: number, y: number];

export type RibbonOptions = {
	themes: Theme[];
	/** Which clips play: every one, or only each theme's main video. */
	clips: "all" | "main";
	/** Called when a photo or a video frame arrives and the spiral needs a redraw. */
	onChange: () => void;
};

/**
 * The story spiral: three unbroken bands of photos and clips wound around one
 * upright axis. The middle band carries each theme's main video. The outer
 * bands carry what supports it and travel further between two themes, so they
 * pass faster while the main video takes its place.
 *
 * A point `s` along a band sits at angle (s - now) / radius and drops as it
 * turns, so whatever is at `now` faces the viewer.
 */
export class Ribbon {
	#canvas: HTMLCanvasElement;
	#options: RibbonOptions;
	#gl: WebGLRenderingContext | null;
	#uniform!: (name: string) => WebGLUniformLocation | null;
	#anisotropy: EXT_texture_filter_anisotropic | null = null;
	#listeners = new AbortController();
	#bands: Band[];
	#photos: Photo[];

	#width = 0;
	#height = 0;
	#radius = 0;
	#eye = 0;
	/** Where its centre is, from the middle of the screen. */
	#shift: Point = [0, 0];
	/** The height of the centre at each theme. */
	#heights: number[] = [];
	#look = { x: 0, y: 0 };
	#lifted: Photo | null = null;
	#tilt: Point = [0, 0];

	constructor(canvas: HTMLCanvasElement, options: RibbonOptions) {
		this.#canvas = canvas;
		this.#options = options;
		const settings = { antialias: true, alpha: false };
		// WebGL 1 can't shrink video frames smoothly, so it is only the fallback.
		this.#gl = (canvas.getContext("webgl2", settings) ??
			canvas.getContext("webgl", settings)) as WebGLRenderingContext | null;

		this.#bands = (["above", "middle", "below"] as const).map((name) => {
			const band: Band = {
				name,
				wrap: name === "middle" ? 1 : WRAP,
				photos: [],
				line: 0,
				stops: [],
				now: 0,
			};
			band.photos = options.themes.flatMap((theme, index) =>
				theme[name].map((media) => {
					const picture = new Image();
					const photo: Photo = {
						...media,
						band,
						theme: index,
						picture,
						texture: null,
						ready: false,
						playing: false,
						fresh: false,
						live: false,
						lift: 0,
						start: 0,
						bottom: 0,
						width: 0,
						height: 0,
						range: null,
					};
					picture.fetchPriority = "low";
					picture.onload = () => {
						this.#uploadPicture(photo);
						this.#options.onChange();
					};
					picture.src = media.image;
					return photo;
				}),
			);
			return band;
		});
		this.#photos = this.#bands.flatMap((band) => band.photos);

		this.#setUp();
		// Phones drop the graphics context of a page left in the background, and
		// only give it back after a preventDefault.
		const { signal } = this.#listeners;
		canvas.addEventListener(
			"webglcontextlost",
			(event) => event.preventDefault(),
			{ signal },
		);
		canvas.addEventListener(
			"webglcontextrestored",
			() => {
				this.#setUp();
				this.#resizeCanvas();
				options.onChange();
			},
			{ signal },
		);
	}

	/** Everything the graphics card holds. Runs again when a lost context returns. */
	#setUp() {
		const gl = this.#gl;
		if (!gl) return;
		gl.getExtension("OES_element_index_uint");
		this.#anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
		this.#uniform = createProgram(gl, VERTEX, FRAGMENT, ["pos", "uv", "face"]);

		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		// Seven floats per vertex: position (3), uv (2), face (2).
		for (const [index, size, offset] of [
			[0, 3, 0],
			[1, 2, 12],
			[2, 2, 20],
		] as const) {
			gl.enableVertexAttribArray(index);
			gl.vertexAttribPointer(index, size, gl.FLOAT, false, 28, offset);
		}
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		for (const photo of this.#photos) {
			photo.texture = gl.createTexture();
			photo.ready = false;
			photo.live = false;
			this.#uploadPicture(photo);
		}
	}

	#uploadPicture(photo: Photo) {
		const { picture } = photo;
		if (photo.live || !picture.complete || !picture.naturalWidth) return;
		// Power-of-two sizes can be mip-mapped in WebGL 1 too, which keeps a photo
		// smooth as it turns away.
		const canvas = document.createElement("canvas");
		const powerOfTwo = (n: number) =>
			2 ** Math.min(11, Math.round(Math.log2(n)));
		canvas.width = powerOfTwo(picture.naturalWidth);
		canvas.height = powerOfTwo(picture.naturalHeight);
		const context = canvas.getContext("2d");
		if (!context) return;
		context.imageSmoothingQuality = "high";
		context.drawImage(picture, 0, 0, canvas.width, canvas.height);
		this.#upload(photo, canvas, true);
	}

	#upload(photo: Photo, source: TexImageSource, mipmaps: boolean) {
		const gl = this.#gl;
		if (!gl) return;
		photo.ready = true;
		gl.bindTexture(gl.TEXTURE_2D, photo.texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
		);
		if (this.#anisotropy)
			gl.texParameterf(
				gl.TEXTURE_2D,
				this.#anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
				8,
			);
	}

	#resizeCanvas() {
		const ratio = pixelRatio();
		this.#canvas.width = Math.round(this.#width * ratio);
		this.#canvas.height = Math.round(this.#height * ratio);
		this.#gl?.viewport(0, 0, this.#canvas.width, this.#canvas.height);
	}

	/**
	 * Every distance follows the radius, so the composition is the same at any size.
	 * In portrait the spiral fills the slot above each theme's text.
	 */
	layout({ width, height, stacked }: Screen, slots: HTMLElement[]) {
		this.#width = width;
		this.#height = height;
		this.#resizeCanvas();

		if (stacked) {
			this.#radius = (slots[0]?.offsetHeight ?? 0) / 2.45;
			this.#shift = [0, 0];
			this.#heights = slots.map(
				({ offsetTop }) => offsetTop + this.#radius * 1.27 - height / 2,
			);
			this.#eye = this.#radius * 6.9;
		} else {
			this.#radius = Math.min(width * 0.215, height * 0.345);
			this.#shift = [width * 0.216, 0];
			this.#heights = slots.map(() => height * 0.022);
			this.#eye = this.#radius * 5.5;
		}

		const R = this.#radius;
		const themes = this.#options.themes.length;
		const [above, middle, below] = this.#bands as [Band, Band, Band];
		const size = (photo: Photo, height: number) => {
			photo.height = Math.min(height * photo.size, (R * 1.6) / photo.ratio);
			photo.width = photo.height * photo.ratio;
		};
		const gap = R * (stacked ? 0.075 : 0.084);
		middle.line = R * 0.526;
		above.line = -R / 2 - gap;
		below.line = R / 2 + gap + (stacked ? 0 : R * 0.07);

		let start = 0;
		middle.stops = [];
		for (const photo of middle.photos) {
			size(photo, R);
			photo.start = start;
			photo.bottom = R / 2;
			if (photo.main) middle.stops.push(start + photo.width / 2);
			start += photo.width + R * GAP;
		}

		// Each outer group is centred on its main video, close enough to read as
		// one collage. The next group is `reach` away.
		const first = middle.stops[0] ?? 0;
		const last = middle.stops.at(-1) ?? 0;
		const reach = ((last - first) / Math.max(1, themes - 1)) * FASTER;
		for (const band of [above, below]) {
			band.stops = [];
			for (const photo of band.photos) size(photo, R * SIDE);
			for (let theme = 0; theme < themes; theme++) {
				const group = band.photos.filter((photo) => photo.theme === theme);
				const wide = group.reduce((sum, photo) => sum + photo.width, 0);
				const space = clamp(
					(reach - wide) / Math.max(1, group.length),
					R * GAP,
					R * 0.16,
				);
				let x = theme * reach - (wide + space * (group.length - 1)) / 2;
				for (const photo of group) {
					photo.start = x;
					photo.bottom =
						band === above
							? band.line - R * 0.026
							: band.line + R * 0.029 + photo.height;
					x += photo.width + space;
				}
				band.stops.push(theme * reach);
			}
		}
	}

	/**
	 * Loads the clips, in the order the visitor meets them. Each new frame
	 * replaces the photo that stood in for it.
	 */
	loadClips() {
		if (this.#listeners.signal.aborted) return;
		const clips = this.#photos
			.filter(({ main }) => main || this.#options.clips === "all")
			.sort(
				(a, b) =>
					a.theme - b.theme || Number(b.main ?? 0) - Number(a.main ?? 0),
			);
		for (const photo of clips) {
			if (!photo.video) continue;
			const player = document.createElement("video");
			player.muted = true;
			player.loop = true;
			player.playsInline = true;
			player.preload = "auto";
			player.src = photo.video;
			photo.player = player;
			const waitForFrame = () => {
				if (!("requestVideoFrameCallback" in player)) return;
				player.requestVideoFrameCallback(() => {
					if (this.#listeners.signal.aborted) return;
					photo.fresh = true;
					this.#options.onChange();
					waitForFrame();
				});
			};
			waitForFrame();
		}
		this.#options.onChange();
	}

	/** Runs the clips near `position` and pauses the rest, or all of them with null. */
	play(position: number | null) {
		for (const photo of this.#photos) {
			const playing =
				position !== null && Math.abs(position - photo.theme) < PLAY_WITHIN;
			if (!photo.player || playing === photo.playing) continue;
			photo.playing = playing;
			// Refused in low power mode; the photo stays.
			if (playing) photo.player.play().catch(() => {});
			else photo.player.pause();
		}
	}

	/**
	 * Draws the spiral at a theme position such as 1.4. At a whole number that
	 * theme's main video faces the visitor.
	 */
	draw(position: number) {
		const gl = this.#gl;
		if (!gl || gl.isContextLost()) return;
		const R = this.#radius;

		for (const band of this.#bands) {
			const index = clamp(Math.floor(position), 0, band.stops.length - 2);
			const from = band.stops[index] ?? 0;
			const to = band.stops[index + 1] ?? from;
			band.now = from + (to - from) * (position - index);
		}
		this.#shift[1] = gsap.utils.interpolate(
			this.#heights,
			clamp(position / (this.#heights.length - 1)),
		);

		const vertices: number[] = [];
		const indices: number[] = [];
		const addVertex = (
			band: Band,
			s: number,
			y: number,
			lift: number,
			u: number,
			v: number,
		) => {
			const [px, py, pz, face, angle] = this.#pointOn(band, s, y, lift);
			// The tiny offset keeps an exact 0 on the front side.
			vertices.push(px, py, pz, u, v, face + 0.0001, angle);
		};
		/** Adds a rectangle that follows the curve. Null when it is out of reach. */
		const addPatch = (
			band: Band,
			start: number,
			width: number,
			top: number,
			bottom: number,
			lift = 0,
		): Range | null => {
			const reach = R * REACH * band.wrap;
			if (start + width < band.now - reach || start > band.now + reach)
				return null;
			const steps = Math.max(1, Math.ceil(width / (R * 0.07)));
			const base = vertices.length / 7;
			const first = indices.length;
			for (let i = 0; i <= steps; i++) {
				const u = i / steps;
				addVertex(band, start + width * u, top, lift, u, 0);
				addVertex(band, start + width * u, bottom, lift, u, 1);
			}
			for (let i = 0; i < steps; i++) {
				const o = base + i * 2;
				indices.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
			}
			return [first, indices.length - first];
		};

		const webgl2 =
			"WebGL2RenderingContext" in window &&
			gl instanceof WebGL2RenderingContext;
		for (const photo of this.#photos) {
			if (photo.fresh && photo.player && photo.player.readyState >= 2) {
				photo.live = true;
				this.#upload(photo, photo.player, webgl2);
			}
			photo.fresh = false;
			photo.range = addPatch(
				photo.band,
				photo.start,
				photo.width,
				photo.bottom - photo.height,
				photo.bottom,
				photo.lift * R * LIFT,
			);
		}
		const firstLine = indices.length;
		for (const band of this.#bands) {
			const reach = R * REACH * band.wrap;
			addPatch(band, band.now - reach, reach * 2, band.line, band.line + 1.5);
		}
		const lines: Range = [firstLine, indices.length - firstLine];

		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
		gl.bufferData(
			gl.ELEMENT_ARRAY_BUFFER,
			new Uint32Array(indices),
			gl.DYNAMIC_DRAW,
		);
		gl.clearColor(...BROWN, 1);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		const uniform = this.#uniform;
		this.#tilt = [0.12 + this.#look.y * 0.05, this.#look.x * 0.13];
		gl.uniform2f(uniform("view"), this.#width, this.#height);
		gl.uniform2f(uniform("shift"), ...this.#shift);
		gl.uniform2f(uniform("tilt"), ...this.#tilt);
		gl.uniform1f(uniform("eye"), this.#eye);
		gl.uniform1f(uniform("pivot"), R);
		gl.uniform3f(uniform("bg"), ...BROWN);
		gl.uniform1f(uniform("dim"), R * 2.6);
		gl.uniform1f(uniform("radius"), Math.max(4, R * 0.0226));

		const drawRange = ([first, count]: Range) =>
			gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4);
		gl.uniform1f(uniform("line"), 0);
		for (const photo of this.#photos) {
			if (!photo.range) continue;
			// The theme in front is lit, the rest step back.
			const near = clamp((0.68 - Math.abs(position - photo.theme)) / 0.3);
			gl.bindTexture(gl.TEXTURE_2D, photo.texture);
			gl.uniform1f(uniform("ready"), photo.ready ? 1 : 0);
			gl.uniform2f(uniform("size"), photo.width, photo.height);
			gl.uniform1f(uniform("fade"), 1 - 0.62 * (1 - near));
			drawRange(photo.range);
		}
		gl.uniform1f(uniform("fade"), 1);
		gl.uniform1f(uniform("line"), 1);
		drawRange(lines);
	}

	/** Position in space of a point of a band, how much it faces the viewer, and its angle. */
	#pointOn(band: Band, s: number, y: number, lift = 0) {
		const distance = s - band.now;
		const radius = this.#radius * band.wrap + lift;
		const angle = distance / (this.#radius * band.wrap);
		return [
			Math.sin(angle) * radius,
			distance * SLOPE + y,
			Math.cos(angle) * radius - this.#radius,
			Math.cos(angle),
			Math.abs(angle),
		] as const;
	}

	/** Same maths as the vertex shader: where a point of a band lands on screen. */
	#project(band: Band, s: number, height: number) {
		const [x, y, depth, face] = this.#pointOn(band, s, height);
		const [a, b] = this.#tilt;
		const z = depth + this.#radius;
		const y1 = Math.cos(a) * y - Math.sin(a) * z;
		const z1 = Math.sin(a) * y + Math.cos(a) * z;
		const x2 = Math.cos(b) * x - Math.sin(b) * z1;
		const z2 = Math.sin(b) * x + Math.cos(b) * z1 - this.#radius;
		const w = (this.#eye - z2) / this.#eye;
		return {
			point: [
				x2 / w + this.#shift[0] + this.#width / 2,
				y1 / w + this.#shift[1] + this.#height / 2,
			] as Point,
			face,
			z: z2,
		};
	}

	/** The front-most photo at a point of the canvas. */
	pick(x: number, y: number) {
		let best: Photo | null = null;
		let nearest = -Infinity;
		for (const photo of this.#photos) {
			const { band, start, width, bottom, height } = photo;
			// Turned away.
			if (Math.abs(start + width / 2 - band.now) > this.#radius * 1.9) continue;
			const top: Point[] = [];
			const base: Point[] = [];
			let depth = 0;
			for (let i = 0; i <= 8; i++) {
				const s = start + (width * i) / 8;
				const upper = this.#project(band, s, bottom - height);
				if (upper.face < 0.12) continue;
				top.push(upper.point);
				base.unshift(this.#project(band, s, bottom).point);
				depth += upper.z;
			}
			depth /= top.length;
			if (top.length < 3 || depth < nearest) continue;

			// Inside when a line from the point crosses the outline an odd number of times.
			const outline = [...top, ...base];
			let inside = false;
			let previous = outline.at(-1) as Point;
			for (const point of outline) {
				const [x1, y1] = point;
				const [x2, y2] = previous;
				if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
					inside = !inside;
				previous = point;
			}
			if (!inside) continue;
			best = photo;
			nearest = depth;
		}
		return best;
	}

	/** Leans towards a point, from -1 to 1 each way, and brings one photo forward. */
	follow(x: number, y: number, lifted: Photo | null) {
		const settings = { overwrite: true, onUpdate: this.#options.onChange };
		gsap.to(this.#look, { x, y, duration: 0.9, ...settings });
		if (lifted === this.#lifted) return;
		this.#lifted = lifted;
		const lift = (_: number, photo: Photo) => (photo === lifted ? 1 : 0);
		gsap.to(this.#photos, { lift, duration: 0.4, ...settings });
	}

	dispose() {
		this.#listeners.abort();
		gsap.killTweensOf([this.#look, ...this.#photos]);
		for (const photo of this.#photos) {
			photo.picture.onload = null;
			photo.player?.pause();
			photo.player?.removeAttribute("src");
			photo.player?.load();
			this.#gl?.deleteTexture(photo.texture);
		}
	}
}
