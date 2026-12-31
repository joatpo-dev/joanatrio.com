// The linked square and ring in fine stone, in front of a wall with carved words.
// PASS says which part of the drawing this is:
// SHADE  the light on the wall and the stone's shadow, on a small map
// GLOW   the light on the stone, on a small map of its surface
// STONE  the stone itself, as a mesh
// WALL   the wall and its letters

precision highp float;
precision highp sampler2D;

uniform mat4 square, ring;      // from each part's own space to the scene
uniform mat4 toSquare, toRing;
uniform vec2 outer;     // half the square's sides
uniform vec2 hole;      // half the hole's sides, negative without one
uniform float wound;    // half the angle the ring covers
uniform float reach;    // everything is within this distance of the centre
uniform float light;    // 0 is flat bone, as the bar in the links, 1 is lit stone
uniform vec3 bone, page;
uniform vec3 keyAt, keyU, keyV, keyGlow;
uniform float lamps;    // how many times further away and larger the lamps are
uniform vec3 from;      // the viewer
uniform float deep;     // from the stone to the wall
uniform vec2 size;      // of the drawing, in pixels
uniform vec2 centre;    // of the scene, in pixels from the bottom left
uniform float fit;      // units on the wall per pixel

const float PI = 3.14159265;
const float HALF = 2.;      // half the thickness of both parts
const float RADIUS = 12.;   // of the ring
const float EDGE = .35;     // rounding of the edges
const float START = PI;     // where the ring starts, behind the square
const vec3 ROOM = vec3(.1, .092, .082);

struct Light { vec3 at, u, v, glow; };
#define KEY Light(keyAt, keyU, keyV, keyGlow)
#define SIDE Light(BESIDE.at * lamps, BESIDE.u * lamps, BESIDE.v * lamps, BESIDE.glow)
const Light BESIDE = Light(vec3(62, 8, 12), vec3(1.52, 0, -7.854), vec3(-3.701, 29.762, -.716), vec3(1.6, 1.49, 1.36));

// Light from a rectangle on a matte surface (Heitz et al. 2016).
vec3 side(vec3 a, vec3 b) {
	float x = dot(a, b), y = abs(x);
	float v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y);
	return cross(a, b) * (x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v);
}
float falls(vec3 p, vec3 n, Light l) {
	vec3 a = normalize(l.at - l.u - l.v - p), b = normalize(l.at + l.u - l.v - p);
	vec3 c = normalize(l.at + l.u + l.v - p), d = normalize(l.at - l.u + l.v - p);
	vec3 f = side(a, b) + side(b, c) + side(c, d) + side(d, a);
	f *= sign(dot(f, l.at - p));
	float len = length(f);
	return max((len * len + dot(n, f)) / (len + 1.), 0.);
}
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float hash(vec2 p) {
	vec3 q = fract(p.xyx * .1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

// --- The surface of both parts. `u` runs along a part and `v` around its section.
/** The share of `v` that a rounded edge takes, next to the flat side after it. */
const float ARC = .2;
/** A point of the section: which edge it belongs to, and the angle on it. */
void section(float v, out vec2 edgeA, out vec2 edgeB, out float turn, out float along) {
	int j = int(floor(v * 4.)) & 3;
	float f = fract(v * 4.);
	const vec2 corners[5] = vec2[](vec2(1, 1), vec2(-1, 1), vec2(-1, -1), vec2(1, -1), vec2(1, 1));
	edgeA = corners[j];
	edgeB = corners[j + 1];
	turn = (float(j) + min(f / ARC, 1.)) * PI / 2.;
	along = max((f - ARC) / (1. - ARC), 0.);
}
/** `side` is 0 to 3, `t` from -1 to 1 along it. */
void squareAt(int side_, float t, float v, out vec3 p, out vec3 n) {
	const float STRAIGHT = .94;
	const vec2 corners[5] = vec2[](vec2(1, 1), vec2(-1, 1), vec2(-1, -1), vec2(1, -1), vec2(1, 1));
	vec2 c = t > 0. ? corners[side_ + 1] : corners[side_], other = t > 0. ? corners[side_] : corners[side_ + 1];
	vec2 axis = (c + other) * .5;
	float k = clamp((abs(t) - STRAIGHT) / (1. - STRAIGHT), 0., 1.);
	vec2 out_ = normalize(mix(axis, c, k));
	vec2 a, b; float turn, along;
	section(v, a, b, turn, along);
	vec2 s = vec2(cos(turn), sin(turn));
	n = vec3(out_ * s.x, s.y);
	vec2 in_ = max(hole, 0.);
	float inner = min(EDGE, min(in_.x, in_.y));
	vec3 ends[2];
	for (int i = 0; i < 2; i++) {
		vec2 e = i == 0 ? a : b;
		float r = e.x > 0. ? EDGE : inner, across = i == 0 ? abs(s.x) : abs(cos(turn));
		vec2 at = e.x > 0. ? outer - r + r * across : in_ + r - r * across;
		float round_ = r * across;
		vec2 to = c * (at - round_) + out_ * round_, back = other * (at - round_) + axis * round_;
		vec2 xy = abs(t) < STRAIGHT ? mix(back, c * (at - round_) + axis * round_, .5 + .5 * abs(t) / STRAIGHT) : to;
		ends[i] = vec3(xy, e.y * (HALF - EDGE) + EDGE * s.y);
	}
	p = mix(ends[0], ends[1], along);
}
/** `u` from 0 to 1 over the arc, a little beyond at its two ends. */
void ringAt(float u, float v, out vec3 p, out vec3 n) {
	const float CAP = .03;
	float angle = START - 2. * wound * (1. - clamp(u, 0., 1.)), shut = max(max(-u, u - 1.) / CAP, 0.);
	vec2 a, b; float turn, along;
	section(v, a, b, turn, along);
	vec2 s = vec2(cos(turn), sin(turn)), q = (mix(a, b, along) * (HALF - EDGE) + EDGE * s) * (1. - min(shut, 1.));
	vec2 way = vec2(cos(angle), sin(angle));
	p = vec3(way * (RADIUS + q.x), q.y);
	n = shut > 0. ? vec3(-way.y, way.x, 0) * (u < 0. ? -1. : 1.) : vec3(way * s.x, s.y);
}
// The map of the surface: `v` across, and the four sides, then the ring, up.
const ivec2 GLOW_SIZE = ivec2(48, 400);
const float SIDE_ROWS = 48., RING_ROWS = 208.;

#if defined(SHADE) || defined(GLOW)
// Distances to both parts, for the rays that look for what is in the way.
float box(vec2 q) { return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - EDGE; }
float corner(vec2 q) { return min(-EDGE, max(q.x, q.y)) + length(max(q + EDGE, 0.)); }
float map(vec3 at) {
	vec3 p = abs((toSquare * vec4(at, 1)).xyz);
	float d = box(vec2(max(corner(p.xy - outer), -corner(p.xy - hole)), p.z - HALF) + EDGE);
	if (wound <= 0.) return d;
	p = (toRing * vec4(at, 1)).xyz;
	float z = abs(p.z) - HALF + EDGE;
	if (wound < PI) {
		float middle = START - wound;
		vec2 q = mat2(cos(middle), -sin(middle), sin(middle), cos(middle)) * p.xy;
		q.y = abs(q.y);
		if ((atan(q.y, q.x) - wound) * RADIUS > -EDGE * 2.) {
			vec2 end = vec2(cos(wound), sin(wound));
			vec3 b = vec3(abs(dot(q, end) - RADIUS) - HALF + EDGE, q.y * end.x - q.x * end.y + EDGE, z);
			return min(d, length(max(b, 0.)) + min(max(b.x, max(b.y, b.z)), 0.) - EDGE);
		}
	}
	return min(d, box(vec2(abs(length(p.xy) - RADIUS) - HALF + EDGE, z)));
}
/** How much of a patch of light arrives. `width` is half its size over its distance. */
float arrives(vec3 p, vec3 ray, float width, float t) {
	float radius = reach + 2., b = dot(p, ray), h = b * b - dot(p, p) + radius * radius;
	if (h < 0. || sqrt(h) < b) return 1.;
	float end = sqrt(h) - b, part = 1.;
	t = max(t, -b - sqrt(h));
	for (int i = 0; i < 32 && t < end; i++) {
		float d = map(p + ray * t);
		part = min(part, d / (width * t));
		t += clamp(d * .9, .15, 6.);
		if (part < -1.) break;
	}
	part = max(part, -1.);
	return .25 * (1. + part) * (1. + part) * (2. - part);
}
float arrives(vec3 p, Light l, int across, float t) {
	float sum = 0.;
	for (int i = 0; i < across * across; i++) {
		vec2 k = (vec2(i % across, i / across) + .5) * 2. / float(across) - 1.;
		vec3 d = l.at + l.u * k.x + l.v * k.y - p;
		float far = length(d);
		sum += arrives(p, d / far, length(l.v) * 1.11 / float(across) / far, t);
	}
	return sum / float(across * across);
}
#endif

#ifdef STONE_VERTEX
out vec3 at, normal, grainAt;
out vec2 glowAt;
flat out vec3 around;
void main() {
	// Along each side of the square, and along the ring. Around both, four points per edge.
	const float along[6] = float[](-1., -.97, -.94, .94, .97, 1.);
	const int SQUARE = 4 * 5, RING = 146;
	int quad = gl_VertexID / 6, corner_ = gl_VertexID % 6, row = quad / 16, col = quad % 16;
	int up = corner_ == 1 || corner_ == 2 || corner_ == 4 ? 1 : 0, over = corner_ == 2 || corner_ == 4 || corner_ == 5 ? 1 : 0;
	col += over;
	float v = (float(col / 4) + float(col % 4) / 3. * ARC) / 4.;
	vec3 p, n;
	bool first = row < SQUARE;
	float y;
	if (first) {
		float t = along[row % 5 + up];
		squareAt(row / 5, t, v, p, n);
		y = float(row / 5) * SIDE_ROWS + .5 + (t * .5 + .5) * (SIDE_ROWS - 1.);
	} else {
		// The first and the last strip close its ends.
		float u = clamp((float(row - SQUARE + up) - 1.) / float(RING - 2), -.03, 1.03);
		int at_ = row - SQUARE + up;
		u = at_ == 0 ? -.03 : at_ == RING ? 1.03 : u;
		ringAt(u, v, p, n);
		if (row == SQUARE || row == SQUARE + RING - 1) { vec3 ignore; ringAt(row == SQUARE ? -.01 : 1.01, v, ignore, n); }
		y = 4. * SIDE_ROWS + .5 + (u + .03) / 1.06 * (RING_ROWS - 1.);
	}
	glowAt = vec2(v, y / float(GLOW_SIZE.y));
	grainAt = first ? p : p + 40.;
	mat4 place = first ? square : ring;
	at = (place * vec4(p, 1)).xyz;
	normal = mat3(place) * n;
	vec3 wall = vec3(at.xy, -deep), front = vec3(0, 0, 1);
	around = page * (keyGlow * falls(wall, front, KEY) + SIDE.glow * falls(wall, front, SIDE) + ROOM);
	// The wall is fixed to the page, like a window seen from another place.
	float w = from.z - at.z, near = 60., far = 400.;
	vec2 onWall = from.xy * w + (at.xy - from.xy) * (from.z + deep);
	gl_Position = vec4((onWall / fit + centre * w) / size * 2. - w, (far + near) / (far - near) * w - 2. * far * near / (far - near), w);
}
#elif defined(FULL_VERTEX)
// One triangle that covers everything, behind the stone.
flat out float base;
void main() {
	vec3 wall = vec3(0, 0, -deep), front = vec3(0, 0, 1);
	base = keyGlow.g * falls(wall, front, KEY) + SIDE.glow.g * falls(wall, front, SIDE) + ROOM.g;
	gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 1, 1);
}
#else
out vec4 color;
#endif

#ifdef SHADE
uniform vec2 mapSize;
void main() {
	vec3 p = vec3((gl_FragCoord.xy / mapSize * size - centre) * fit, -deep), n = vec3(0, 0, 1);
	float key = keyGlow.g * falls(p, n, KEY), rest = SIDE.glow.g * falls(p, n, SIDE), open = 0.;
	for (int i = 0; i < 6; i++) {
		float r = sqrt((float(i) + .5) / 6.), angle = float(i) * 2.39996;
		open += arrives(p, vec3(r * cos(angle), r * sin(angle), sqrt(1. - r * r)), .46, 1.) / 6.;
	}
	vec2 back = bone.rb * .11 * (key + ROOM.g) * (1. - open);
	float left = key * arrives(p, KEY, 3, 1.) + rest * arrives(p, normalize(SIDE.at - p), .25, 1.) + ROOM.g * open;
	color = vec4(min((left + back) / (key + rest + ROOM.g), 1.), key, rest + ROOM.g);
}
#endif

#ifdef GLOW
void main() {
	float v = gl_FragCoord.x / float(GLOW_SIZE.x), y = gl_FragCoord.y;
	vec3 p, n;
	bool first = y < 4. * SIDE_ROWS;
	if (first) squareAt(int(y / SIDE_ROWS), (mod(y, SIDE_ROWS) - .5) / (SIDE_ROWS - 1.) * 2. - 1., v, p, n);
	else ringAt((y - 4. * SIDE_ROWS - .5) / (RING_ROWS - 1.) * 1.06 - .03, v, p, n);
	mat4 place = first ? square : ring;
	p = (place * vec4(p, 1)).xyz;
	n = mat3(place) * n;
	vec3 q = p + n * .05;
	float key = falls(p, n, KEY) > 1e-4 ? arrives(q, KEY, 2, .06) : 0.;
	float beside = falls(p, n, SIDE) > 1e-4 ? arrives(q, normalize(SIDE.at - p), .16, .06) : 0.;
	// What comes from the room and the wall, through cones around the normal.
	vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), s = cross(n, t);
	float open = 0., fromWall = 0.;
	for (int i = 0; i < 7; i++) {
		float r = sqrt((float(i) + .5) / 7.), angle = float(i) * 2.39996, far = .3, clear = 1.;
		vec3 d = normalize(t * r * cos(angle) + s * r * sin(angle) + n * sqrt(1. - r * r));
		for (int j = 0; j < 7; j++) {
			float h = map(p + d * far);
			clear = min(clear, h / (far * .42));
			far += max(h, .3 + far * .25);
			if (clear < -.6 || far > 28.) break;
		}
		clear = smoothstep(-.6, 1., clear) / 7.;
		open += clear;
		fromWall += clear * smoothstep(.45, -.45, d.z);
	}
	color = vec4(key, beside, open, fromWall);
}
#endif

#ifdef STONE
uniform sampler2D glow;
in vec3 at, normal, grainAt;
in vec2 glowAt;
flat in vec3 around;
float noise(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	f = f * f * (3. - 2. * f);
	vec4 a = vec4(0, 1, 57, 58) + dot(i, vec3(1, 57, 113)), b = a + 113.;
	vec4 u = fract(a * .1031), v = fract(b * .1031);
	u *= u + 33.33; u = fract(u * (u + u));
	v *= v + 33.33; v = fract(v * (v + v));
	vec4 m = mix(u, v, f.z);
	vec2 k = mix(m.xz, m.yw, f.x);
	return mix(k.x, k.y, f.y);
}
/** A light, reflected by a slightly polished surface. */
float shines(vec3 p, vec3 reflected, Light l) {
	vec3 n = normalize(cross(l.u, l.v));
	float t = dot(l.at - p, n) / dot(reflected, n);
	if (t < 0.) return 0.;
	vec3 q = p + reflected * t - l.at;
	vec2 half_ = vec2(length(l.u), length(l.v)), at = abs(vec2(dot(q, l.u), dot(q, l.v)) / half_);
	float blur = .335 * distance(p, l.at);
	vec2 e = smoothstep(half_ + blur, half_ - blur, at);
	return e.x * e.y * min(1., half_.x / blur) * min(1., half_.y / blur);
}
void main() {
	vec3 flat_ = toScreen(bone), n = normalize(normal), ray = normalize(at - from), l = grainAt;
	color = vec4(flat_, 1);
	if (light == 0.) return;
	// Fine stone: a little tone, a few pits and a little tooth, fixed to the parts.
	// Each grain fades out before it gets finer than the pixels, so it never shimmers.
	vec3 k = smoothstep(vec3(1.1), vec3(.45), fit / max(-dot(n, ray), .08) * vec3(7, 15.5, 13));
	float coarse = noise(l * 14.);
	float grain = (coarse - .5) * .5 * k.x + (noise(l * 31.) - .5) * .3 * k.y + (noise(l * 3.1) - .5) * .2;
	float pit = smoothstep(.8, .92, noise(l * 3.6 + 9.) * .7 + coarse * .3) * k.x;
	vec3 albedo = bone * .93 * (1. + grain * .26 - pit * .34);
	if (k.z > 0.) {
		vec3 tooth = vec3(noise(l * 26.), noise(l * 26. + 31.), noise(l * 26. + 67.)) - .5;
		n = normalize(n + .1 * k.z * (tooth - n * dot(tooth, n)));
	}
	vec4 arrived = texture(glow, glowAt);
	vec3 key = keyGlow * arrived.x, beside = SIDE.glow * arrived.y;
	float open = arrived.z;
	// The rest comes off the stone itself.
	vec3 bounce = albedo * (keyGlow * .018 + SIDE.glow * .012 + ROOM * .7) * (1. - open);
	vec3 matte = key * falls(at, n, KEY) + beside * falls(at, n, SIDE) + ROOM * (open - arrived.w) + around * arrived.w + bounce;
	vec3 r = reflect(ray, n);
	float sheen = .034 + .56 * pow(1. - max(-dot(n, ray), 0.), 5.);
	vec3 polish = key * shines(at, r, KEY) + beside * shines(at, r, SIDE)
		+ mix(ROOM, around, smoothstep(.3, -.3, r.z)) * mix(open, 1., .3);
	vec3 lit = albedo * matte * (1. - sheen) + polish * sheen;
	lit = min(lit, .6) + .4 * (1. - exp(-max(lit - .6, 0.) / .4));
	// The dots hide the steps between neighbouring colours in the soft light.
	color.rgb = mix(flat_, toScreen(lit), light) + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.) / 255.;
}
#endif

#ifdef WALL
uniform sampler2D shade;    // how much of the light is left, twice, and the light of both lamps
uniform sampler2D words;    // distance to the letters, in heights of a capital
uniform vec4 spots[2];      // each line on the wall: left, baseline, height and width, in units
uniform vec4 cells[2];      // and in the picture: left, baseline, and the size of one height, from 0 to 1
uniform float rise;         // how far the words have been cut
const float LIP = .22;
const float DEPTH = .03;    // of the cut, in heights of a capital
const float STRENGTH = .4;  // of the words against the bare wall, so that the stone leads
/** Distance to the nearest letter, in units: negative inside one. */
float letters(vec2 p) {
	int i = p.y > (spots[0].y + spots[1].y + spots[1].z) * .5 ? 0 : 1;
	vec4 s = spots[i], c = cells[i];
	const float PAD = .12;
	vec2 q = (p - s.xy) / s.z, high = vec2(s.w / s.z + PAD, 1. + PAD), kept = clamp(q, vec2(-PAD), high);
	return (texture(words, c.xy + kept * c.zw).r + distance(q, kept)) * s.z;
}
/** Away from the letter. Taken wide, so the cut sides of round letters are clean. */
vec2 away(vec2 p) {
	float e = max(.035 * spots[0].z, fit * 2.);
	vec2 g = vec2(0);
	for (int i = 0; i < 4; i++) {
		vec2 d = vec2(i & 1, i >> 1) * 2. - 1.;
		g += d * letters(p + d * e * .7);
	}
	return normalize(g + 1e-6);
}
/** The light on something of the wall, against the light on a bare wall. */
flat in float base;
vec3 tone(float ink, float lit) {
	return mix(page, page * .45, ink) * (lit > 1. ? 1. + .45 * (1. - exp(-(lit - 1.) * .9)) : lit);
}
/** How much of the lamp a point at this depth sees, past the letter's sides. */
float seen(vec2 p, float depth, float ease) {
	vec3 to = keyAt - vec3(p, -deep - depth);
	vec2 way = to.xy / to.z * depth;
	float soft = length(keyV) / to.z * depth, part = 1., far = max(length(way), .1), t = .05 + .07 * hash(gl_FragCoord.xy);
	// It moves on by the distance to the nearest side, from a different start at each
	// pixel, so the shadow has no steps.
	for (int i = 0; i < 9; i++) {
		float d = -letters(p + way * t);
		part = min(part, ease + d / (soft * t));
		if (part < -1. || t == 1.) break;
		t = min(t + clamp(d / far * .8, .07, .3), 1.);
	}
	return smoothstep(-1., 1., part);
}
void main() {
	vec2 full = vec2(textureSize(shade, 0)), at = gl_FragCoord.xy / size * full - .5, f = fract(at);
	at -= f;
	vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w3 = f * f * f / 6.;
	vec2 g0 = w0 + w1, g1 = 1. - g0, a = (at - .5 + w1 / g0) / full, b = (at + 1.5 + w3 / g1) / full;
	vec4 s = (texture(shade, a) * g0.x + texture(shade, vec2(b.x, a.y)) * g1.x) * g0.y
		+ (texture(shade, vec2(a.x, b.y)) * g0.x + texture(shade, b) * g1.x) * g1.y;
	vec3 left = mix(vec3(1), vec3(s.x, (s.x + s.y) * .5, s.y), light);

	vec2 p = (gl_FragCoord.xy - centre) * fit;
	vec3 up = vec3(0, 0, 1);
	float depth = DEPTH * spots[0].z * rise, d = depth > .01 ? letters(p) : 9., lip = min(LIP, depth);
	float edge = clamp(.5 - d / fit, 0., 1.), bottom = 1., z = 0.;
	vec3 bare = tone(0., (s.z + s.w) / base), face = bare, cut = vec3(0);
	vec2 way = (p - from.xy) / (from.z + deep);
	if (edge > 0.) {
		// The view goes in and stops at a side or at the bottom.
		float speed = max(length(way), 1e-4), gap = d;
		for (int i = 0; i < 6 && z < depth; i++) {
			gap = letters(p + way * z);
			if (gap > -.01) break;
			z += -gap / speed;
		}
		bottom = clamp((z - depth) * speed / fit + 1., 0., 1.);
		vec2 q = p + way * depth;
		float inside = max(-letters(q), 0.), hid = 0.;
		for (int i = 1; i < 6; i++) { float r = float(i * i) * .28; hid += max(r - inside, 0.) / r; }
		cut = tone(1., (s.z * seen(q, depth, 0.) + s.w * (1. - hid * .2)) / base);
	}
	if (d < lip && (edge < 1. || bottom < 1.)) {
		// The cut side, or the rounded edge above it, which leans towards the letter.
		bool above = d > 0. || bottom == 1.;
		z = above ? 0. : min(z, depth);
		float lean = above ? clamp(1. - d / lip, 0., 1.) : 1.;
		vec2 q = p + way * z;
		vec3 n = vec3(-away(q) * lean, sqrt(1. - lean * lean)), o = vec3(q, -deep - z);
		float open = z > 0. ? 1. - .5 * z / depth : 1. - .3 * lean;
		float lit = keyGlow.g * falls(o, n, KEY) * (above ? 1. : seen(q, z, .6)) + (SIDE.glow.g * falls(o, n, SIDE) + ROOM.g) * open;
		face = tone(smoothstep(.6, 1., z / depth), lit / base);
		cut = mix(face, cut, bottom);
	}
	float shown = smoothstep(0., .6, light);
	color = vec4(toScreen(mix(bare, mix(face, cut, edge), STRENGTH * rise) * left) + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.) / 255., 1) * shown;
}
#endif
