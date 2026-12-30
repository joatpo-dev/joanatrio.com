// The story's three themes. Each has one main video, plus photos and clips that
// support it on the bands above and below. Pictures show Joan and the places
// around the work. Rounds, Joan's own app, is the only product on screen.
// Files live in public/story.

export type Media = {
	image: string;
	/** Plays in place of `image` while its theme is in front. */
	video?: string;
	/** Width divided by height. */
	ratio: number;
	/** Share of the band's height. */
	size: number;
	/** The theme's main video. Scrolling rests on it. */
	main?: boolean;
};

export type Theme = {
	title: string;
	text: string;
	/** Short rows under the text. */
	notes?: { label: string; detail: string }[];
	middle: Media[];
	above: Media[];
	below: Media[];
};

const photo = (file: string, ratio: number, size = 1): Media => ({
	image: `/story/${file}.webp`,
	ratio,
	size,
});

const clip = (file: string, size = 1, ratio = 1.6): Media => ({
	...photo(file, ratio, size),
	video: `/story/${file}.mp4`,
});

const main = (file: string): Media => ({ ...clip(file), main: true });

export const themes: Theme[] = [
	{
		title: "My story",
		text: "I'm Joan, a programmer from Barcelona with two years of experience.",
		middle: [
			clip("table", 0.94, 0.8),
			main("hello"),
			photo("barcelona", 1.6, 0.86),
		],
		above: [clip("talk", 0.86), clip("phone", 0.96, 1.25), clip("day", 0.82)],
		below: [clip("morning", 0.96), clip("handstand", 0.88, 0.7)],
	},
	{
		title: "Working at a startup",
		text: "I'm a programmer at dropick.",
		middle: [main("kitchen"), clip("think", 0.94, 0.7)],
		above: [
			photo("office", 1.6, 0.8),
			photo("cafe", 0.973, 0.98),
			clip("desk", 0.96),
		],
		below: [clip("typing", 0.82), photo("me", 0.956), clip("notes", 0.88)],
	},
	{
		title: "Building from scratch",
		text: "My own projects, which I design and build end to end.",
		notes: [
			{ label: "Rounds", detail: "Interval timer app" },
			{ label: "This website", detail: "Design and code" },
			{ label: "Next", detail: "More to come" },
		],
		middle: [main("rounds"), photo("wall", 0.751, 0.9)],
		above: [clip("kneel", 0.96), clip("code", 0.84)],
		below: [clip("scratch", 0.86), clip("evening", 0.96, 1.25)],
	},
];
