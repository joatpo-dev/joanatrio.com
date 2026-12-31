import site from "@tanstack/react-start/server-entry";

declare module "@tanstack/react-start" {
	interface Register {
		server: { requestContext: { nonce: string } };
	}
}

/**
 * A page with the browser's protections on: only the site's own files load,
 * only inline scripts with this request's nonce run, and no other site can
 * show the page in a frame.
 */
async function page(request: Request) {
	const nonce = crypto.randomUUID();
	const response = await site.fetch(request, { context: { nonce } });
	const headers = new Headers(response.headers);
	headers.set(
		"Content-Security-Policy",
		[
			"default-src 'self'",
			`script-src 'self' 'nonce-${nonce}'`,
			// Elements carry `style` attributes, which can't have a nonce.
			"style-src 'self' 'unsafe-inline'",
			"object-src 'none'",
			"base-uri 'none'",
			"form-action 'none'",
			"frame-ancestors 'none'",
		].join("; "),
	);
	headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	headers.set(
		"Permissions-Policy",
		"camera=(), geolocation=(), microphone=(), payment=(), usb=()",
	);
	return new Response(response.body, { status: response.status, headers });
}

export default {
	/**
	 * Clips reach this code first (`runWorkerFirst` in `cloudflare.config.ts`).
	 * Safari only plays video served in byte ranges, and Cloudflare's static
	 * files always come whole, so the requested bytes are cut out here.
	 */
	async fetch(
		request: Request,
		env: { ASSETS: { fetch: (request: Request) => Promise<Response> } },
	) {
		if (!new URL(request.url).pathname.endsWith(".mp4")) {
			return page(request);
		}

		const file = await env.ASSETS.fetch(request);
		if (file.status !== 200) return file;

		const headers = new Headers(file.headers);
		headers.set("Accept-Ranges", "bytes");

		const [, first, last] =
			request.headers.get("Range")?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
		const ifRange = request.headers.get("If-Range");
		if (
			request.method !== "GET" ||
			(!first && !last) ||
			(ifRange && ifRange !== headers.get("ETag"))
		) {
			return new Response(file.body, { headers });
		}

		const bytes = await file.arrayBuffer();
		const size = bytes.byteLength;
		// "bytes=-500" asks for the last 500 bytes.
		const start = first ? Number(first) : Math.max(size - Number(last), 0);
		const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
		if (start > end) {
			headers.set("Content-Range", `bytes */${size}`);
			headers.delete("Content-Length");
			return new Response(null, { status: 416, headers });
		}

		headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
		headers.set("Content-Length", String(end - start + 1));
		return new Response(bytes.slice(start, end + 1), { status: 206, headers });
	},
};
