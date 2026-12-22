export const VIMEO_EMBED_ORIGIN = 'https://player.vimeo.com';

const VIMEO_VIDEO_ID_PATTERN = /^\d+$/;
const VIMEO_PRIVACY_HASH_PATTERN = /^[0-9a-f]+$/i;

/**
 * Everything the player shows beyond play, the progress bar, volume and full screen. Some of these only
 * take effect when the plan of the Vimeo account that owns the video allows it.
 */
const HIDDEN_PLAYER_PARTS = [
	'title',
	'byline',
	'portrait',
	'badge',
	'vimeo_logo',
	'pip',
	'speed',
	'quality_selector',
	'cc',
	'transcript',
	'chapters',
	'audio_track',
	'chromecast',
	'airplay',
];

export interface VimeoVideo {
	/** The number in the video's Vimeo address. */
	id: string;
	/** The extra code in the address of an unlisted video. Leave it empty when the video has none. */
	privacyHash?: string;
}

/**
 * The address of the embedded player for one video. It starts playing as soon as it loads, because the
 * visitor has already pressed play on the page, and it begins at the chosen moment of the programme.
 */
export function vimeoEmbedUrl({ id, privacyHash }: VimeoVideo, startSeconds = 0): string {
	if (!VIMEO_VIDEO_ID_PATTERN.test(id)) {
		throw new Error(`Not a Vimeo video id: "${id}"`);
	}
	if (privacyHash && !VIMEO_PRIVACY_HASH_PATTERN.test(privacyHash)) {
		throw new Error(`Not a Vimeo privacy hash: "${privacyHash}"`);
	}

	const url = new URL(`/video/${id}`, VIMEO_EMBED_ORIGIN);
	if (privacyHash) url.searchParams.set('h', privacyHash);
	url.searchParams.set('autoplay', '1');
	url.searchParams.set('playsinline', '1');
	// Asks Vimeo not to track the visitor.
	url.searchParams.set('dnt', '1');
	HIDDEN_PLAYER_PARTS.forEach((part) => url.searchParams.set(part, '0'));
	if (startSeconds > 0) url.hash = `t=${startSeconds}s`;
	return url.toString();
}
