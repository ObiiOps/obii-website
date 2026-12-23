import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HOME_EPISODE_START_SECONDS } from '../../src/data/homeEpisode.ts';
import { vimeoEmbedUrl } from '../../src/lib/vimeo.ts';

// A made-up number that only checks how the address is built.
const SAMPLE_ID = '123';

describe('vimeoEmbedUrl', () => {
	it('starts the home page video at the BHP discussion as soon as it loads', () => {
		const url = new URL(vimeoEmbedUrl({ id: SAMPLE_ID }, HOME_EPISODE_START_SECONDS));

		assert.equal(url.origin, 'https://player.vimeo.com');
		assert.equal(url.pathname, '/video/123');
		assert.equal(url.searchParams.get('autoplay'), '1');
		assert.equal(url.hash, '#t=637s');
	});

	it('hides the author details and the extra controls, but keeps the basic controls', () => {
		const { searchParams } = new URL(vimeoEmbedUrl({ id: SAMPLE_ID }));
		const hidden = [...searchParams].filter(([, value]) => value === '0').map(([name]) => name);

		assert.deepEqual(hidden.sort(), [
			'airplay', 'audio_track', 'badge', 'byline', 'cc', 'chapters', 'chromecast', 'pip',
			'portrait', 'quality_selector', 'speed', 'title', 'transcript', 'vimeo_logo',
		]);
		assert.equal(searchParams.has('controls'), false);
		assert.equal(searchParams.has('background'), false);
	});

	it('adds the privacy hash only when the video has one', () => {
		assert.equal(new URL(vimeoEmbedUrl({ id: SAMPLE_ID, privacyHash: 'abc123' })).searchParams.get('h'), 'abc123');
		assert.equal(new URL(vimeoEmbedUrl({ id: SAMPLE_ID, privacyHash: '' })).searchParams.has('h'), false);
	});

	it('throws when the id or the privacy hash is not valid', () => {
		assert.throws(() => vimeoEmbedUrl({ id: '' }), /Vimeo video id/);
		assert.throws(() => vimeoEmbedUrl({ id: '123"><script>' }), /Vimeo video id/);
		assert.throws(() => vimeoEmbedUrl({ id: SAMPLE_ID, privacyHash: 'a&b' }), /Vimeo privacy hash/);
	});
});
