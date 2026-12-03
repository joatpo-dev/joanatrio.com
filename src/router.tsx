import { createRouter } from "@tanstack/react-router";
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
		defaultViewTransition: true,
	});
}
