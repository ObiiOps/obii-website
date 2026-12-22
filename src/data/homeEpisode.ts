import type { VimeoVideo } from '../lib/vimeo';

/**
 * The video behind the BHP example on the home page: "the call", 2 November 2026.
 * It only plays on the sites allowed in the video's Vimeo embed settings.
 */
export const HOME_EPISODE_VIMEO_VIDEO: VimeoVideo = { id: '1257459143', privacyHash: '1c68c0122c' };

/** Playback starts where the BHP discussion begins (10:37). */
export const HOME_EPISODE_START_SECONDS = 10 * 60 + 37;

export const HOME_EPISODE_TITLE = 'the call, 2 November 2026: BHP discussion on ausbiz';
