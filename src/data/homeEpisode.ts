import type { VimeoVideo } from '../lib/vimeo';

/**
 * The video behind the BHP example on the home page: "the call", 2 November 2026.
 * TODO: add the Vimeo id. Until then, pressing play shows the "could not be loaded" message.
 */
export const HOME_EPISODE_VIMEO_VIDEO: VimeoVideo = { id: '', privacyHash: '' };

/** Playback starts where the BHP discussion begins (10:37). */
export const HOME_EPISODE_START_SECONDS = 10 * 60 + 37;

export const HOME_EPISODE_TITLE = 'the call, 2 November 2026: BHP discussion on ausbiz';
