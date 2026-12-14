import { YOUTUBE_EMBED_ORIGIN, youtubeEmbedUrl } from '../lib/youtube';

const PLAYER_SELECTOR = '[data-episode-player]';
const YOUTUBE_PAUSE_COMMAND = JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] });
const PLAY_BUTTON_SELECTOR = '[data-episode-play]';
const ERROR_SELECTOR = '[data-episode-error]';
const PLAYING_CLASS = 'is-playing';

/** The tracking tools that may be on the page. Each one is absent on previews and local builds. */
interface TrackedWindow extends Window {
	dataLayer?: unknown[];
	posthog?: { capture: (eventName: string, properties?: Record<string, unknown>) => void };
	fbq?: (command: string, eventName: string, properties?: Record<string, unknown>) => void;
}

/** Tells each tracking tool that a visitor started an episode. */
function reportPlay(title: string): void {
	const tracked = window as TrackedWindow;
	const pagePath = window.location.pathname;

	tracked.dataLayer?.push({ event: 'episode_play', episode_title: title, page_path: pagePath });
	tracked.posthog?.capture('episode_played', { episode_title: title, page_path: pagePath });
	tracked.fbq?.('trackCustom', 'EpisodePlay', { title });
}

/** Asks an embedded YouTube player to pause. It is ignored if the player has not finished loading. */
function pauseYoutubeFrame(frame: HTMLIFrameElement): void {
	frame.contentWindow?.postMessage(YOUTUBE_PAUSE_COMMAND, YOUTUBE_EMBED_ORIGIN);
}

/** Keeps one episode playing at a time on pages with several players. */
function pauseOtherPlayers(current: HTMLElement): void {
	document.querySelectorAll<HTMLVideoElement>(`${PLAYER_SELECTOR} video`).forEach((video) => {
		if (video !== current && !video.paused) video.pause();
	});
	document.querySelectorAll<HTMLIFrameElement>(`${PLAYER_SELECTOR} iframe`).forEach((frame) => {
		if (frame !== current) pauseYoutubeFrame(frame);
	});
}

function createYoutubeFrame(videoId: string, title: string): HTMLIFrameElement {
	const frame = document.createElement('iframe');
	frame.src = youtubeEmbedUrl(videoId);
	frame.title = title;
	frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
	frame.allowFullscreen = true;
	// YouTube refuses to play when the page hides where the visitor came from.
	frame.referrerPolicy = 'strict-origin-when-cross-origin';
	return frame;
}

/** Swaps the poster for the full interview on YouTube once the visitor presses play. */
function setUpYoutubePlayer(player: HTMLElement, button: HTMLButtonElement, videoId: string): void {
	const errorMessage = player.querySelector<HTMLElement>(ERROR_SELECTOR);

	button.addEventListener('click', () => {
		const title = player.dataset.title ?? '';
		let frame: HTMLIFrameElement;
		try {
			frame = createYoutubeFrame(videoId, title);
		} catch {
			if (errorMessage) errorMessage.hidden = false;
			return;
		}

		if (errorMessage) errorMessage.hidden = true;
		pauseOtherPlayers(frame);
		player.classList.add(PLAYING_CLASS);
		player.append(frame);
		frame.focus();
		reportPlay(title);
		pauseWhenOutOfView(player, () => pauseYoutubeFrame(frame));
	});
}

function createVideo(src: string, startSeconds: number, title: string): HTMLVideoElement {
	const video = document.createElement('video');
	video.controls = true;
	video.playsInline = true;
	video.preload = 'metadata';
	video.title = title;
	// The media fragment starts playback at the chosen moment of the programme.
	video.src = `${src}#t=${startSeconds}`;

	// Fallback for browsers that ignore the media fragment.
	video.addEventListener(
		'loadedmetadata',
		() => {
			if (video.currentTime < startSeconds) video.currentTime = startSeconds;
		},
		{ once: true },
	);

	return video;
}

function setUpPlayer(player: HTMLElement): void {
	const button = player.querySelector<HTMLButtonElement>(PLAY_BUTTON_SELECTOR);
	const errorMessage = player.querySelector<HTMLElement>(ERROR_SELECTOR);
	if (!button) return;

	const youtubeId = player.dataset.youtubeId;
	if (youtubeId) {
		setUpYoutubePlayer(player, button, youtubeId);
		return;
	}

	const src = player.dataset.src;
	const startSeconds = Number(player.dataset.start ?? 0);
	if (!src || !Number.isFinite(startSeconds)) return;

	button.addEventListener('click', () => {
		const video = createVideo(src, startSeconds, player.dataset.title ?? '');

		video.addEventListener(
			'error',
			() => {
				video.remove();
				player.classList.remove(PLAYING_CLASS);
				if (errorMessage) errorMessage.hidden = false;
			},
			{ once: true },
		);

		video.addEventListener('play', () => pauseOtherPlayers(video));
		video.addEventListener('playing', () => reportPlay(player.dataset.title ?? ''), { once: true });

		if (errorMessage) errorMessage.hidden = true;
		player.classList.add(PLAYING_CLASS);
		player.append(video);
		video.focus();

		// The click allows playback with sound. If the browser still refuses, the controls stay available.
		video.play().catch(() => undefined);
		pauseWhenOutOfView(player, () => {
			if (!video.paused) video.pause();
		});
	});
}

/** Stops playback once the visitor scrolls the player off screen. They press play to resume. */
function pauseWhenOutOfView(player: HTMLElement, pause: () => void): void {
	if (!('IntersectionObserver' in window)) return;

	const observer = new IntersectionObserver((entries) => {
		const isOutOfView = entries.some((entry) => !entry.isIntersecting);
		if (isOutOfView) pause();
	});
	observer.observe(player);
}

export function initEpisodePlayers(): void {
	document.querySelectorAll<HTMLElement>(PLAYER_SELECTOR).forEach(setUpPlayer);
}
