import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { Film } from "./-index.film";
import { Story } from "./-index.story";

export const Route = createFileRoute("/")({
	head: () => seo({ path: "/" }),
	component: Home,
});

function Home() {
	return (
		<main>
			<Film />
			<Story />
		</main>
	);
}
