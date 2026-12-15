import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KOCHIE_EPISODES, KOCHIE_PODCAST } from '../../src/data/kochieEpisodes.ts';
import { isPodcastLink, minutesLabel } from '../../src/lib/podcast.ts';
import { isYoutubeVideoId, youtubeEmbedUrl } from '../../src/lib/youtube.ts';

describe('youtubeEmbedUrl', () => {
	it('builds a privacy-friendly player address that starts playing straight away', () => {
		const url = new URL(youtubeEmbedUrl('AOfnni7Wsi0'));

		assert.equal(url.origin, 'https://www.youtube-nocookie.com');
		assert.equal(url.pathname, '/embed/AOfnni7Wsi0');
		assert.equal(url.searchParams.get('autoplay'), '1');
		assert.equal(url.searchParams.get('playsinline'), '1');
	});

	it('lets the page pause the player and hides videos from other channels', () => {
		const url = new URL(youtubeEmbedUrl('AOfnni7Wsi0'));

		assert.equal(url.searchParams.get('enablejsapi'), '1');
		assert.equal(url.searchParams.get('rel'), '0');
	});

	it('throws when the video id is not a YouTube id', () => {
		assert.throws(() => youtubeEmbedUrl('not an id'), /YouTube video id/);
		assert.throws(() => youtubeEmbedUrl('AOfnni7Wsi0"><script>'), /YouTube video id/);
		assert.throws(() => youtubeEmbedUrl(''), /YouTube video id/);
	});
});

describe('isYoutubeVideoId', () => {
	it('accepts an 11 character id and rejects anything else', () => {
		assert.equal(isYoutubeVideoId('tFwiRGng-kE'), true);
		assert.equal(isYoutubeVideoId('x222y3v9cnw'), true);
		assert.equal(isYoutubeVideoId('short'), false);
		assert.equal(isYoutubeVideoId('https://youtu.be/tFwiRGng-kE'), false);
	});
});

describe('KOCHIE_EPISODES', () => {
	it('lists the seven interviews', () => {
		assert.equal(KOCHIE_EPISODES.length, 7);
	});

	it('gives every interview a valid YouTube id, a poster and a running time', () => {
		for (const episode of KOCHIE_EPISODES) {
			assert.equal(isYoutubeVideoId(episode.youtubeId), true, `${episode.slug} has no valid YouTube id`);
			assert.equal(episode.posterUrl, `/images/kochie/${episode.slug}.jpg`);
			assert.match(episode.duration, /^\d{1,2}:\d{2}$/, `${episode.slug} has no running time`);
		}
	});

	it('does not point two interviews at the same video', () => {
		const ids = KOCHIE_EPISODES.map((episode) => episode.youtubeId);

		assert.equal(new Set(ids).size, ids.length);
	});

	it('leaves each podcast link empty or pointing at the right app', () => {
		for (const episode of [...KOCHIE_EPISODES, KOCHIE_PODCAST]) {
			assert.ok(episode.applePodcastsUrl === '' || isPodcastLink('apple', episode.applePodcastsUrl));
			assert.ok(episode.spotifyUrl === '' || isPodcastLink('spotify', episode.spotifyUrl));
		}
	});

	it('names the show', () => {
		assert.equal(KOCHIE_PODCAST.name, 'Koch & Co');
	});
});

describe('isPodcastLink', () => {
	it('accepts a secure address on the app’s own site', () => {
		assert.equal(isPodcastLink('apple', 'https://podcasts.apple.com/au/podcast/a-show/id123'), true);
		assert.equal(isPodcastLink('spotify', 'https://open.spotify.com/episode/abc123'), true);
	});

	it('rejects an empty value, another site, a lookalike site and an insecure address', () => {
		assert.equal(isPodcastLink('apple', ''), false);
		assert.equal(isPodcastLink('apple', 'https://open.spotify.com/episode/abc123'), false);
		assert.equal(isPodcastLink('apple', 'https://podcasts.apple.com.example.com/x'), false);
		assert.equal(isPodcastLink('spotify', 'http://open.spotify.com/episode/abc123'), false);
		assert.equal(isPodcastLink('spotify', 'not a link'), false);
	});
});

describe('minutesLabel', () => {
	it('rounds a running time to whole minutes', () => {
		assert.equal(minutesLabel('34:29'), '34 min');
		assert.equal(minutesLabel('30:52'), '31 min');
	});

	it('never shows less than one minute', () => {
		assert.equal(minutesLabel('0:14'), '1 min');
	});
});
