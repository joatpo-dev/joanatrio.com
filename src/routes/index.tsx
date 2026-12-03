import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { projects } from "@/lib/site";
import { ProjectScenes } from "./-index.scenes";

export const Route = createFileRoute("/")({
	head: () => seo({ path: "/", image: projects[0]?.image }),
	component: Home,
});

function Home() {
	return (
		<main>
			<ProjectScenes />
		</main>
	);
}
