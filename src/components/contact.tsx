import { Reveal } from "@/components/reveal";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** `reveal={false}` when a parent animates the content in itself, like the home page's outro. */
export function Contact({
	className,
	reveal = true,
}: {
	className?: string;
	reveal?: boolean;
}) {
	const intro = (
		<>
			<p className="eyebrow">Contact</p>
			<h2 className="mt-4 font-display text-display uppercase">Let's talk</h2>
			<a
				href={`mailto:${site.email}`}
				className="link mt-8 inline-block text-2xl md:text-4xl"
			>
				{site.email}
			</a>
		</>
	);

	return (
		<section
			id="contact"
			className={cn(
				"relative flex min-h-svh flex-col justify-between bg-dusk px-5 pt-32 pb-8 md:px-10",
				className,
			)}
		>
			{reveal ? <Reveal>{intro}</Reveal> : <div>{intro}</div>}
			<footer className="mt-24 flex flex-col gap-4 border-ink/10 border-t pt-6 text-muted text-sm md:flex-row md:items-center md:justify-between">
				<ul className="flex gap-6">
					{site.links.map((link) => (
						<li key={link.label}>
							<a href={link.href} className="link hover:text-ink">
								{link.label}
							</a>
						</li>
					))}
				</ul>
				<p>
					© {new Date().getFullYear()} {site.name}
				</p>
			</footer>
		</section>
	);
}
