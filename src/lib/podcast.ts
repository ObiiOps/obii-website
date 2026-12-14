export type PodcastPlatform = 'apple' | 'spotify';

interface PlatformDetails {
	label: string;
	/** The only site a link for this app may point to. */
	host: string;
}

export const PODCAST_PLATFORMS: Readonly<Record<PodcastPlatform, PlatformDetails>> = {
	apple: { label: 'Apple Podcasts', host: 'podcasts.apple.com' },
	spotify: { label: 'Spotify', host: 'open.spotify.com' },
};

/** True when the address is a secure link to the named podcast app. An empty value means "not ready yet". */
export function isPodcastLink(platform: PodcastPlatform, url: string): boolean {
	try {
		const parsed = new URL(url);
		return parsed.protocol === 'https:' && parsed.hostname === PODCAST_PLATFORMS[platform].host;
	} catch {
		return false;
	}
}

const SECONDS_PER_MINUTE = 60;

/** Turns a running time such as "34:29" into "34 min" for a card. */
export function minutesLabel(duration: string): string {
	const [minutes = 0, seconds = 0] = duration.split(':').map(Number);
	const rounded = Math.max(1, Math.round(minutes + seconds / SECONDS_PER_MINUTE));
	return `${rounded} min`;
}
