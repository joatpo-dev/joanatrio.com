import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { seo } from "@/lib/seo";
import { useCheckpoints } from "./-index.checkpoints";
import { Film } from "./-index.film";
import { Loader } from "./-index.loader";
import { Nav } from "./-index.nav";
import { Story } from "./-index.story";

export const Route = createFileRoute("/")({
	head: () => seo({ path: "/" }),
	component: Home,
});

function Home() {
	const [loading, setLoading] = useState(true);
	useCheckpoints();
	useEffect(() => {
		// The scrollbar is back, which changes the width the sections measured.
		if (!loading) ScrollTrigger.refresh();
	}, [loading]);

	return (
		<>
			<p role="status" className="sr-only">
				{loading ? "Loading" : "Loaded"}
			</p>
			{loading && <Loader onDone={() => setLoading(false)} />}
			<div inert={loading}>
				<Nav />
				<main>
					<Film />
					<Story />
				</main>
			</div>
		</>
	);
}
