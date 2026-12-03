// Placeholder content: swap names, links and images for real ones.
export const site = {
	url: "https://joanatrio.com",
	name: "Joan Atrio",
	initials: "JA",
	role: "Developer & creator",
	status: "Building things for the web",
	email: "hello@example.com",
	links: [
		{ label: "GitHub", href: "https://github.com/" },
		{ label: "LinkedIn", href: "https://www.linkedin.com/" },
		{ label: "YouTube", href: "https://www.youtube.com/" },
	],
};

/** Top-level pages, in menu order. The sitemap lists these plus every project. */
export const pages = [
	{ to: "/", label: "Home" },
	{ to: "/projects", label: "Projects" },
	{ to: "/contact", label: "Contact" },
] as const;

export type Project = {
	slug: string;
	title: string;
	summary: string;
	year: string;
	tags: string[];
	url: string;
	image: string;
};

export const placeholderImage = (seed: string) =>
	`https://picsum.photos/seed/${seed}/1600/1000`;

export const projects: Project[] = [
	{
		slug: "northwind",
		title: "Northwind",
		summary: "A placeholder project about tools that make data feel lighter.",
		year: "2026",
		tags: ["Web app", "Design"],
		url: "https://example.com",
		image: placeholderImage("northwind"),
	},
	{
		slug: "harbor",
		title: "Harbor",
		summary: "A placeholder project about calm interfaces for busy teams.",
		year: "2025",
		tags: ["Product", "Frontend"],
		url: "https://example.com",
		image: placeholderImage("harbor"),
	},
];
