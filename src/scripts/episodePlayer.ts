import { VIMEO_EMBED_ORIGIN, vimeoEmbedUrl, type VimeoVideo } from '../lib/vimeo';
import { YOUTUBE_EMBED_ORIGIN, youtubeEmbedUrl } from '../lib/youtube';

const PLAYER_SELECTOR = '[data-episode-player]';
const YOUTUBE_PAUSE_COMMAND = JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] });
const VIMEO_PAUSE_COMMAND = JSON.stringify({ method: 'pause' });
const PLAY_BUTTON_SELECTOR = '[data-episode-play]';
const ERROR_SELECTOR = '[data-episode-error]';
const PLAYING_CLASS = 'is-playing';
const THEATRE_SELECTOR = '[data-episode-theatre]';
const LISTEN_SELECTOR = '.listen';
const DARK_LISTEN_CLASS = 'dark';
// Below this width a card already fills the screen, so the interview plays inside the card.
const THEATRE_MEDIA_QUERY = '(min-width: 761px)';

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

/** Asks an embedded player to pause. It is ignored if the player has not finished loading. */
function pauseFrame(frame: HTMLIFrameElement): void {
	if (frame.src.startsWith(`${VIMEO_EMBED_ORIGIN}/`)) {
		frame.contentWindow?.postMessage(VIMEO_PAUSE_COMMAND, VIMEO_EMBED_ORIGIN);
		return;
	}
	frame.contentWindow?.postMessage(YOUTUBE_PAUSE_COMMAND, YOUTUBE_EMBED_ORIGIN);
}

/** Keeps one episode playing at a time on pages with several players. */
function pauseOtherPlayers(current: HTMLElement): void {
	document.querySelectorAll<HTMLVideoElement>(`${PLAYER_SELECTOR} video`).forEach((video) => {
		if (video !== current && !video.paused) video.pause();
	});
	document.querySelectorAll<HTMLIFrameElement>(`${PLAYER_SELECTOR} iframe`).forEach((frame) => {
		if (frame !== current) pauseFrame(frame);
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

function createVimeoFrame(video: VimeoVideo, startSeconds: number, title: string): HTMLIFrameElement {
	const frame = document.createElement('iframe');
	// The video only plays on approved sites, so Vimeo must see which site the visitor came from.
	// This is set before the address so that it applies to the first request.
	frame.referrerPolicy = 'strict-origin-when-cross-origin';
	frame.allow = 'autoplay; fullscreen; picture-in-picture';
	frame.title = title;
	frame.src = vimeoEmbedUrl(video, startSeconds);
	return frame;
}

/** True when the page has the large player and the screen is wide enough for it to be an improvement. */
function canUseTheatre(theatre: HTMLDialogElement | null): theatre is HTMLDialogElement {
	return theatre !== null && typeof theatre.showModal === 'function' && window.matchMedia(THEATRE_MEDIA_QUERY).matches;
}

/** Copies the card's listen buttons into the large player, restyled for its dark background. */
function copyListenLinks(player: HTMLElement): Node | null {
	const listen = player.closest('article')?.querySelector<HTMLElement>(LISTEN_SELECTOR);
	if (!listen) return null;

	const copy = listen.cloneNode(true) as HTMLElement;
	copy.classList.add(DARK_LISTEN_CLASS);
	return copy;
}

/** Plays the interview in the large player that opens over the page. */
function openTheatre(theatre: HTMLDialogElement, player: HTMLElement, videoId: string): void {
	const title = player.dataset.title ?? '';
	const stage = theatre.querySelector<HTMLElement>('[data-theatre-stage]');
	const errorMessage = theatre.querySelector<HTMLElement>('[data-theatre-error]');
	const kicker = theatre.querySelector<HTMLElement>('[data-theatre-kicker]');
	const headline = theatre.querySelector<HTMLElement>('[data-theatre-headline]');
	const listenSlot = theatre.querySelector<HTMLElement>('[data-theatre-listen]');
	if (!stage) return;

	if (kicker) kicker.textContent = player.dataset.kicker ?? '';
	if (headline) headline.textContent = player.dataset.headline ?? title;
	const listenLinks = copyListenLinks(player);
	listenSlot?.replaceChildren(...(listenLinks ? [listenLinks] : []));

	let frame: HTMLIFrameElement | null = null;
	try {
		frame = createYoutubeFrame(videoId, title);
	} catch {
		frame = null;
	}
	if (errorMessage) errorMessage.hidden = frame !== null;
	stage.replaceChildren(...(frame ? [frame] : []));

	if (frame) pauseOtherPlayers(frame);
	theatre.showModal();
	if (frame) reportPlay(title);
}

/** Closes the large player from its button or a click outside it, and stops the video on any close. */
function setUpTheatre(theatre: HTMLDialogElement): void {
	theatre.querySelector('[data-theatre-close]')?.addEventListener('click', () => theatre.close());
	theatre.addEventListener('click', (event) => {
		if (event.target === theatre) theatre.close();
	});
	// Removing the player is what stops the sound. The browser returns focus to the play button.
	theatre.addEventListener('close', () => {
		theatre.querySelector('[data-theatre-stage]')?.replaceChildren();
	});
}

/** Swaps the poster for an embedded player, which loads only at this point. */
function playInPlace(player: HTMLElement, createFrame: () => HTMLIFrameElement): void {
	const errorMessage = player.querySelector<HTMLElement>(ERROR_SELECTOR);
	let frame: HTMLIFrameElement;
	try {
		frame = createFrame();
	} catch {
		if (errorMessage) errorMessage.hidden = false;
		return;
	}

	if (errorMessage) errorMessage.hidden = true;
	pauseOtherPlayers(frame);
	player.classList.add(PLAYING_CLASS);
	player.append(frame);
	frame.focus();
	reportPlay(player.dataset.title ?? '');
	pauseWhenOutOfView(player, () => pauseFrame(frame));
}

/** Plays the full interview on YouTube once the visitor presses play. */
function setUpYoutubePlayer(
	player: HTMLElement,
	button: HTMLButtonElement,
	videoId: string,
	theatre: HTMLDialogElement | null,
): void {
	button.addEventListener('click', () => {
		if (canUseTheatre(theatre)) {
			openTheatre(theatre, player, videoId);
			return;
		}

		playInPlace(player, () => createYoutubeFrame(videoId, player.dataset.title ?? ''));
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

function setUpPlayer(player: HTMLElement, theatre: HTMLDialogElement | null): void {
	const button = player.querySelector<HTMLButtonElement>(PLAY_BUTTON_SELECTOR);
	const errorMessage = player.querySelector<HTMLElement>(ERROR_SELECTOR);
	if (!button) return;

	const youtubeId = player.dataset.youtubeId;
	if (youtubeId) {
		setUpYoutubePlayer(player, button, youtubeId, theatre);
		return;
	}

	const startSeconds = Number(player.dataset.start ?? 0);
	const vimeoId = player.dataset.vimeoId;
	if (vimeoId !== undefined) {
		const video = { id: vimeoId, privacyHash: player.dataset.vimeoHash };
		button.addEventListener('click', () => {
			playInPlace(player, () => createVimeoFrame(video, startSeconds, player.dataset.title ?? ''));
		});
		return;
	}

	const src = player.dataset.src;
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
	const theatre = document.querySelector<HTMLDialogElement>(THEATRE_SELECTOR);
	if (theatre) setUpTheatre(theatre);

	document.querySelectorAll<HTMLElement>(PLAYER_SELECTOR).forEach((player) => setUpPlayer(player, theatre));
}
