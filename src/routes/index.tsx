import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { Film } from "./-index.film";
import { Nav } from "./-index.nav";
import { Story } from "./-index.story";

export const Route = createFileRoute("/")({
	head: () => seo({ path: "/" }),
	component: Home,
});

function Home() {
	return (
		<>
			<Nav />
			<main>
				<Film />
				<Story />
			</main>
		</>
	);
}
