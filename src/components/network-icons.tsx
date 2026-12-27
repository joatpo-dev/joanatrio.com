import { networks } from "@/lib/site";
import { cn } from "@/lib/utils";

export function NetworkIcons({ className }: { className?: string }) {
	return (
		// Pulled out so the first icon, not its touch area, lines up with the margin.
		<ul className={cn("-ml-[11px] flex", className)}>
			{networks.map(({ name, url, icon }) => (
				<li key={name}>
					<a
						href={url}
						target="_blank"
						rel="noopener"
						aria-label={name}
						className="grid size-11 place-items-center transition-transform hover:-translate-y-[3px] active:scale-92"
					>
						<span
							className="size-[22px] bg-current"
							style={{ mask: `url(${icon}) center / contain no-repeat` }}
						/>
					</a>
				</li>
			))}
		</ul>
	);
}
