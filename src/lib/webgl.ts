/** Compiles and activates a program. `attributes` get their locations in list order. */
export function createProgram(
	gl: WebGLRenderingContext,
	vertex: string,
	fragment: string,
	attributes: string[],
) {
	const program = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		// Null only when the context is already lost; it is rebuilt once restored.
		if (!shader) continue;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	attributes.forEach((name, index) => {
		gl.bindAttribLocation(program, index, name);
	});
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
		throw new Error(gl.getProgramInfoLog(program) ?? "Shader failed to link");
	// biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
	gl.useProgram(program);

	const locations = new Map<string, WebGLUniformLocation | null>();
	/** Location of a uniform, looked up once. */
	return (name: string) => {
		const known = locations.get(name);
		if (known !== undefined) return known;
		const location = gl.getUniformLocation(program, name);
		locations.set(name, location);
		return location;
	};
}

export const pixelRatio = () => Math.min(devicePixelRatio || 1, 2);
