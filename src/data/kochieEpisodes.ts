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
}

const POSTER_DIR = '/images/kochie';

function episode(slug: string, guest: string, title: string, youtubeId: string, duration: string): KochieEpisode {
	return { slug, guest, title, youtubeId, duration, posterUrl: `${POSTER_DIR}/${slug}.jpg` };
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
