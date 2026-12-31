import { createRouter } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";
import { GlobalError } from "@/components/global-error";
import { NotFound } from "@/components/not-found";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	return createRouter({
		routeTree,
		defaultPreload: "intent",
		defaultErrorComponent: GlobalError,
		defaultNotFoundComponent: NotFound,
		scrollRestoration: true,
		// Marks the page's own inline scripts as allowed; see `src/server.ts`.
		ssr: { nonce: getGlobalStartContext()?.nonce },
	});
}
