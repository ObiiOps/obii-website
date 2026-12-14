/** The player host that sets no tracking cookies until the visitor presses play. */
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function isYoutubeVideoId(value: string): boolean {
	return YOUTUBE_VIDEO_ID_PATTERN.test(value);
}

/**
 * The address of the embedded player for one video. It starts playing as soon as it loads, because the
 * visitor has already pressed play on the card, and it accepts a pause command from the page.
 */
export function youtubeEmbedUrl(videoId: string): string {
	if (!isYoutubeVideoId(videoId)) {
		throw new Error(`Not a YouTube video id: "${videoId}"`);
	}

	const url = new URL(`/embed/${videoId}`, YOUTUBE_EMBED_ORIGIN);
	url.searchParams.set('autoplay', '1');
	url.searchParams.set('playsinline', '1');
	url.searchParams.set('enablejsapi', '1');
	url.searchParams.set('rel', '0');
	return url.toString();
}
