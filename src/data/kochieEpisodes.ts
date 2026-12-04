export interface KochieEpisode {
	slug: string;
	guest: string;
	title: string;
	/** Link to the hosted MP4. Leave empty until the video is hosted: the card then shows "Coming soon". */
	videoUrl: string;
	/** Still frame shown on the card before the clip plays. */
	posterUrl: string;
	/** Running time as shown on the card, for example "0:26". */
	duration: string;
}

const VIDEO_DIR = '/videos/kochie';
const POSTER_DIR = '/images/kochie';

function episode(slug: string, guest: string, title: string, duration: string): KochieEpisode {
	return { slug, guest, title, duration, videoUrl: `${VIDEO_DIR}/${slug}.mp4`, posterUrl: `${POSTER_DIR}/${slug}.jpg` };
}

export const KOCHIE_EPISODES: readonly KochieEpisode[] = [
	episode('geoff-wilson', 'Geoff Wilson', 'Time in the market beats timing the market', '0:26'),
	episode('ian-macoun', 'Ian Macoun', "Why the best fund managers aren't rock stars", '0:50'),
	episode('luci-ellis', 'Luci Ellis', "The AI boom won't all end well", '0:31'),
	episode('luke-yeaman', 'Luke Yeaman', 'Australia needs to get out of its own way', '0:21'),
	episode('ray-david', 'Ray David', "FOMO is an investor's worst enemy", '1:04'),
	episode('martin-crabb', 'Martin Crabb', "Private credit's hidden risk", '0:30'),
	episode('armina-rosenberg', 'Armina Rosenberg', 'Why Crocs is one of her top holdings', '0:14'),
];
