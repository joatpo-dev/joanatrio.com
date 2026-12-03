import { createFileRoute } from "@tanstack/react-router";
import { Contact } from "@/components/contact";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
	head: () => seo({ title: "Contact", path: "/contact" }),
	component: ContactPage,
});

function ContactPage() {
	return (
		<main>
			<h1 className="sr-only">Contact</h1>
			<Contact />
		</main>
	);
}
