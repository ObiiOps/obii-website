const PLAYER_SELECTOR = '[data-episode-player]';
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

/** Keeps one episode playing at a time on pages with several players. */
function pauseOtherVideos(current: HTMLVideoElement): void {
	document.querySelectorAll<HTMLVideoElement>(`${PLAYER_SELECTOR} video`).forEach((video) => {
		if (video !== current && !video.paused) video.pause();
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
	const src = player.dataset.src;
	const startSeconds = Number(player.dataset.start ?? 0);
	if (!button || !src || !Number.isFinite(startSeconds)) return;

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

		video.addEventListener('play', () => pauseOtherVideos(video));
		video.addEventListener('playing', () => reportPlay(player.dataset.title ?? ''), { once: true });

		if (errorMessage) errorMessage.hidden = true;
		player.classList.add(PLAYING_CLASS);
		player.append(video);
		video.focus();

		// The click allows playback with sound. If the browser still refuses, the controls stay available.
		video.play().catch(() => undefined);
		pauseWhenOutOfView(player, video);
	});
}

/** Stops playback once the visitor scrolls the player off screen. They press play to resume. */
function pauseWhenOutOfView(player: HTMLElement, video: HTMLVideoElement): void {
	if (!('IntersectionObserver' in window)) return;

	const observer = new IntersectionObserver((entries) => {
		const isOutOfView = entries.some((entry) => !entry.isIntersecting);
		if (isOutOfView && !video.paused) video.pause();
	});
	observer.observe(player);
}

export function initEpisodePlayers(): void {
	document.querySelectorAll<HTMLElement>(PLAYER_SELECTOR).forEach(setUpPlayer);
}
