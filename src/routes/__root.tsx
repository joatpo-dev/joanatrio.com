import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { Loader } from "@/components/loader";
import { Nav } from "@/components/nav";
import { SmoothScroll } from "@/components/smooth-scroll";
import { introScript } from "@/lib/intro";
import { seo } from "@/lib/seo";
import appCss from "@/styles/app.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ name: "theme-color", content: "#16141c" },
			...seo().meta,
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
			{ rel: "manifest", href: "/site.webmanifest" },
		],
		scripts: [{ children: introScript }],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		// The intro script adds a data attribute to <html> before React hydrates.
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
				<noscript>
					<style>{"[data-loader]{display:none}"}</style>
				</noscript>
			</head>
			<body>
				<SmoothScroll />
				<Loader />
				<Nav />
				{children}
				<TanStackRouterDevtools position="bottom-left" />
				<Scripts />
			</body>
		</html>
	);
}
