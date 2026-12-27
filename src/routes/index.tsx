import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { Film } from "./-index.film";

export const Route = createFileRoute("/")({
	head: () => seo({ path: "/" }),
	component: Home,
});

function Home() {
	return (
		<main>
			<Film />
		</main>
	);
}
