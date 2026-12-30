// The story's three themes. Each has one main video, plus photos and clips that
// support it on the bands above and below. Pictures show Joan and the places
// around the work, never product screens: those go out of date with a rebrand.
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

/** A free Mixkit clip standing in until Joan has one of their own. */
const stock = clip;

const main = (file: string): Media => ({ ...clip(file), main: true });

/** Like `stock`, for a theme's main video. */
const stockMain = main;

export const themes: Theme[] = [
	{
		title: "My story",
		text: "I'm Joan, a programmer from Barcelona with two years of experience.",
		middle: [
			photo("pull", 0.562, 0.9),
			stockMain("story"),
			stock("park", 0.94, 0.7),
		],
		above: [
			stock("gym", 0.86),
			stock("latte", 1, 0.8),
			photo("para", 1.778, 0.78),
			stock("cove", 0.86),
		],
		below: [photo("pushup", 1.778, 0.78), clip("arm"), stock("beach", 0.84)],
	},
	{
		title: "Working at a startup",
		text: "I'm a programmer at dropick.",
		middle: [stockMain("startup"), stock("sagrada", 0.94, 0.7)],
		above: [
			stock("tower", 0.8),
			photo("cafe", 0.973, 0.98),
			stock("blocks", 0.96),
		],
		below: [stock("typing", 0.82), photo("me", 0.956), stock("columbus", 0.88)],
	},
	{
		title: "Building from scratch",
		text: "My own projects, which I design and build end to end.",
		notes: [
			{ label: "Rounds", detail: "Interval timer app" },
			{ label: "This website", detail: "Design and code" },
			{ label: "Next", detail: "More to come" },
		],
		middle: [main("scratch"), photo("wall", 0.751, 0.9)],
		above: [
			stock("editor", 0.82),
			clip("kneel", 0.96),
			stock("notebook", 0.84),
		],
		below: [
			stock("desk", 0.84),
			stock("keyboard", 0.96, 1.25),
			stock("sunset", 0.84),
		],
	},
];
