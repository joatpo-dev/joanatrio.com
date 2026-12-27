export const site = {
	url: "https://joanatrio.com",
	name: "Joan Atrio",
	description:
		"Front-end developer based in Barcelona. Web in React, mobile in Flutter.",
	email: "joanatriopozo123@gmail.com",
};

export type Network = {
	name: string;
	handle: string;
	url: string;
	/** Used as a mask, so it takes the text colour. */
	icon: string;
};

export const networks: Network[] = [
	{
		name: "YouTube",
		handle: "@JoanAtrio",
		url: "https://www.youtube.com/@JoanAtrio",
		icon: "/icons/youtube.svg",
	},
	{
		name: "LinkedIn",
		handle: "joan-atrio-pozo",
		url: "https://www.linkedin.com/in/joan-atrio-pozo/",
		icon: "/icons/linkedin.svg",
	},
	{
		name: "GitHub",
		handle: "joatpo-dev",
		url: "https://github.com/joatpo-dev",
		icon: "/icons/github.svg",
	},
];
