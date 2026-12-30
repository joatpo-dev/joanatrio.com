import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	server: {
		port: 3000,
	},
	resolve: {
		tsconfigPaths: true,
	},
	// Pre-bundle CJS shims so named ESM imports work in the browser.
	// Fixes: useSyncExternalStoreWithSelector from use-sync-external-store/shim/with-selector
	optimizeDeps: {
		include: [
			"use-sync-external-store",
			"use-sync-external-store/shim",
			"use-sync-external-store/shim/with-selector",
			"use-sync-external-store/shim/with-selector.js",
		],
	},
	plugins: [
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
	],
});
