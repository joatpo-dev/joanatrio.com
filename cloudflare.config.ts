import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	accountId: "352e7a0feb4156f3027d7c19843fe04d",
	worker: {
		name: "joanatrio-com",
		compatibilityDate: "2026-12-30",
		entrypoint: "./src/server.ts",
		assets: { runWorkerFirst: ["/film/*.mp4", "/story/*.mp4"] },
		env: { ASSETS: bindings.assets() },
		observability: { enabled: true },
		domains: ["joanatrio.com", "www.joanatrio.com"],
	},
});
