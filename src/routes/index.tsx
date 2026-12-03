import { createFileRoute } from "@tanstack/react-router";
import { Contact } from "@/components/contact";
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
			<Contact className="-mt-[100svh] rounded-t-[28px]" />
		</main>
	);
}
