import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	fetchArticle,
	fetchArticleSummaries,
	formatEditionDate,
	parseArticle,
	parseArticleSummary,
} from '../../src/lib/insights/feed.ts';

const summary = (overrides: Record<string, unknown> = {}) => ({
	slug: 'a-first-article',
	title: 'A first article',
	excerpt: 'Short summary.',
	tags: ['Banking', 'Jobs'],
	edition_date: '2026-11-13',
	published_at: '2026-11-13T03:00:36.592Z',
	hero: { url: 'https://media.example.com/hero.webp', alt: '', width: 1672, height: 941 },
	...overrides,
});

const reply = (body: unknown, status = 200) =>
	Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

describe('parseArticleSummary', () => {
	it('reads the fields the pages use', () => {
		assert.deepEqual(parseArticleSummary(summary()), {
			slug: 'a-first-article',
			title: 'A first article',
			excerpt: 'Short summary.',
			tags: ['Banking', 'Jobs'],
			editionDate: '2026-11-13',
			publishedAt: '2026-11-13T03:00:36.592Z',
			hero: { url: 'https://media.example.com/hero.webp', alt: '', width: 1672, height: 941 },
		});
	});

	it('refuses a slug that is not safe to use as a page address', () => {
		assert.throws(() => parseArticleSummary(summary({ slug: '../admin' })), /slug/);
		assert.throws(() => parseArticleSummary(summary({ slug: '' })), /slug/);
	});

	it('refuses an article with no title', () => {
		assert.throws(() => parseArticleSummary(summary({ title: '  ' })), /title/);
	});

	it('falls back to the publish time when there is no edition date', () => {
		assert.equal(parseArticleSummary(summary({ edition_date: undefined })).editionDate, '2026-11-13');
	});

	it('leaves out a hero image that is missing or not secure', () => {
		assert.equal(parseArticleSummary(summary({ hero: null })).hero, null);
		assert.equal(parseArticleSummary(summary({ hero: { url: 'http://media.example.com/a.webp' } })).hero, null);
	});

	it('ignores tags that are not text', () => {
		assert.deepEqual(parseArticleSummary(summary({ tags: ['Banking', 7, ''] })).tags, ['Banking']);
	});
});

describe('parseArticle', () => {
	it('falls back to the title and excerpt when search and social text is missing', () => {
		const article = parseArticle(summary({ doc: { type: 'doc', content: [] } }));
		assert.equal(article.metaTitle, 'A first article');
		assert.equal(article.metaDescription, 'Short summary.');
		assert.equal(article.socialTitle, 'A first article');
		assert.equal(article.socialDescription, 'Short summary.');
		assert.equal(article.region, '');
	});

	it('reads the body images and leaves out any that are not secure', () => {
		const media = {
			'img-1': { url: 'https://media.example.com/a.webp', width: 1600, height: 900 },
			'img-2': { url: 'http://media.example.com/b.webp' },
			'img-3': 'not an image',
		};
		const article = parseArticle(summary({ doc: { type: 'doc', content: [] }, media }));
		assert.deepEqual(article.media, { 'img-1': { url: 'https://media.example.com/a.webp', alt: '', width: 1600, height: 900 } });
	});

	it('gives an article with no body images an empty set', () => {
		assert.deepEqual(parseArticle(summary({ doc: { type: 'doc', content: [] } })).media, {});
	});

	it('refuses an article with no body', () => {
		assert.throws(() => parseArticle(summary()), /body/);
	});
});

describe('fetchArticleSummaries', () => {
	it('follows the feed until it says there are no more articles', async () => {
		const requests: unknown[] = [];
		const fetcher = (_url: unknown, init?: RequestInit) => {
			const body = JSON.parse(String(init?.body));
			requests.push(body);
			return body.cursor
				? reply({ items: [summary({ slug: 'second' })], has_more: false, next_cursor: null })
				: reply({ items: [summary()], has_more: true, next_cursor: 'c1' });
		};
		const articles = await fetchArticleSummaries(fetcher as typeof fetch);
		assert.deepEqual(articles.map((a) => a.slug), ['a-first-article', 'second']);
		assert.deepEqual(requests, [{ action: 'list' }, { action: 'list', cursor: 'c1' }]);
	});

	it('stops the build when the feed keeps returning the same article', async () => {
		const fetcher = () => reply({ items: [summary()], has_more: true, next_cursor: 'c1' });
		await assert.rejects(fetchArticleSummaries(fetcher as typeof fetch), /more than once/);
	});

	it('stops the build when the feed is down', async () => {
		const fetcher = () => reply({ error: 'boom' }, 500);
		await assert.rejects(fetchArticleSummaries(fetcher as typeof fetch), /500/);
	});

	it('stops the build when the feed changes shape', async () => {
		const fetcher = () => reply({ articles: [] });
		await assert.rejects(fetchArticleSummaries(fetcher as typeof fetch), /items/);
	});
});

describe('fetchArticle', () => {
	it('asks for one article by its slug', async () => {
		let sent: unknown;
		const fetcher = (_url: unknown, init?: RequestInit) => {
			sent = JSON.parse(String(init?.body));
			return reply(summary({ doc: { type: 'doc', content: [] } }));
		};
		const article = await fetchArticle('a-first-article', fetcher as typeof fetch);
		assert.deepEqual(sent, { action: 'get', slug: 'a-first-article' });
		assert.equal(article.slug, 'a-first-article');
	});
});

describe('formatEditionDate', () => {
	it('writes the date the Australian way', () => {
		assert.equal(formatEditionDate('2026-11-13'), '13 November 2026');
	});
});
