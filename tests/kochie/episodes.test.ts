import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KOCHIE_EPISODES } from '../../src/data/kochieEpisodes.ts';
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
});
