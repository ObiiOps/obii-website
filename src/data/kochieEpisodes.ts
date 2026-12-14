export interface KochieEpisode {
	slug: string;
	guest: string;
	title: string;
	/** The id of the full interview on YouTube (unlisted). Leave empty until it is ready: the card then shows "Coming soon". */
	youtubeId: string;
	/** Still frame shown on the card before the interview plays. */
	posterUrl: string;
	/** Running time as shown on the card, for example "30:40". */
	duration: string;
	/** Link to this interview on Apple Podcasts. Leave empty until it is published: the button then shows "Soon". */
	applePodcastsUrl: string;
	/** Link to this interview on Spotify. Leave empty until it is published. */
	spotifyUrl: string;
}

/** The podcast as a whole. Add the show's own links here once it is listed in each app. */
export const KOCHIE_PODCAST = {
	name: 'Koch & Co',
	applePodcastsUrl: '',
	spotifyUrl: '',
} as const;

/** The day ausbiz published these interviews, as YYYY-MM-DD. Search engines show it beside each video. */
export const KOCHIE_PUBLISHED_ON = '2026-12-08';

const POSTER_DIR = '/images/kochie';

function episode(slug: string, guest: string, title: string, youtubeId: string, duration: string): KochieEpisode {
	return {
		slug,
		guest,
		title,
		youtubeId,
		duration,
		posterUrl: `${POSTER_DIR}/${slug}.jpg`,
		applePodcastsUrl: '',
		spotifyUrl: '',
	};
}

export const KOCHIE_EPISODES: readonly KochieEpisode[] = [
	episode('geoff-wilson', 'Geoff Wilson', 'Time in the market beats timing the market', 'AOfnni7Wsi0', '34:29'),
	episode('ian-macoun', 'Ian Macoun', "Why the best fund managers aren't rock stars", 'zJHIAAQwiAY', '29:25'),
	episode('luci-ellis', 'Luci Ellis', "The AI boom won't all end well", 'Cwu0-P3Nb0w', '30:37'),
	episode('luke-yeaman', 'Luke Yeaman', 'Australia needs to get out of its own way', '8QTTvvhMOAI', '30:49'),
	episode('ray-david', 'Ray David', "FOMO is an investor's worst enemy", 'AldWR3vYDZU', '30:52'),
	episode('martin-crabb', 'Martin Crabb', "Private credit's hidden risk", 'x222y3v9cnw', '27:06'),
	episode('armina-rosenberg', 'Armina Rosenberg', 'Why Crocs is one of her top holdings', 'tFwiRGng-kE', '30:40'),
];
