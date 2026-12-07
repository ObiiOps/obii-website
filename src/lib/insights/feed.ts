/**
 * Reads published articles from OBII's editorial app. Runs when the website is built, never in the visitor's browser.
 *
 * Any problem with the feed throws, which stops the build. The website then keeps showing its last good version
 * instead of going live with missing or broken articles.
 */

export const INSIGHTS_FEED_URL = 'https://editorial-creation-obii.base44.app/functions/publicArticles';
export const INSIGHTS_PATH = '/insights/';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_PAGES = 50;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATE_LENGTH = 10;

export interface ArticleImage {
	url: string;
	alt: string;
	width?: number;
	height?: number;
}

export interface ArticleSummary {
	slug: string;
	title: string;
	excerpt: string;
	tags: readonly string[];
	/** The article's date as YYYY-MM-DD. */
	editionDate: string;
	publishedAt: string;
	hero: ArticleImage | null;
}

export interface Article extends ArticleSummary {
	/** The body as a tree of blocks. Turn it into HTML with renderDoc. */
	doc: unknown;
	/** Pictures used in the body, by the reference each picture block carries. */
	media: Readonly<Record<string, ArticleImage>>;
	region: string;
	metaTitle: string;
	metaDescription: string;
	socialTitle: string;
	socialDescription: string;
}

type FeedRecord = Record<string, unknown>;

function asRecord(value: unknown, what: string): FeedRecord {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new Error(`Insights feed: expected ${what} to be an object.`);
	}
	return value as FeedRecord;
}

function optionalText(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

function requiredText(record: FeedRecord, key: string): string {
	const value = optionalText(record[key]);
	if (!value) throw new Error(`Insights feed: an article has no ${key}.`);
	return value;
}

function positiveNumber(value: unknown): number | undefined {
	return typeof value === 'number' && value > 0 ? value : undefined;
}

function parseImage(value: unknown): ArticleImage | null {
	if (typeof value !== 'object' || value === null) return null;
	const image = value as FeedRecord;
	const url = optionalText(image.url);
	if (!url.startsWith('https://')) return null;
	return { url, alt: optionalText(image.alt), width: positiveNumber(image.width), height: positiveNumber(image.height) };
}

function parseMedia(value: unknown): Record<string, ArticleImage> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	const images = Object.entries(value).flatMap(([ref, item]) => {
		const image = parseImage(item);
		return image ? [[ref, image] as const] : [];
	});
	return Object.fromEntries(images);
}

function parseSlug(record: FeedRecord): string {
	const slug = optionalText(record.slug);
	if (!SLUG_PATTERN.test(slug)) throw new Error(`Insights feed: "${slug}" is not a usable article slug.`);
	return slug;
}

function parseEditionDate(record: FeedRecord, publishedAt: string): string {
	const editionDate = optionalText(record.edition_date);
	const date = DATE_PATTERN.test(editionDate) ? editionDate : publishedAt.slice(0, DATE_LENGTH);
	if (!DATE_PATTERN.test(date)) throw new Error('Insights feed: an article has no usable date.');
	return date;
}

export function parseArticleSummary(value: unknown): ArticleSummary {
	const record = asRecord(value, 'an article');
	const publishedAt = optionalText(record.published_at);
	const tags = Array.isArray(record.tags) ? record.tags.map(optionalText).filter(Boolean) : [];
	return {
		slug: parseSlug(record),
		title: requiredText(record, 'title'),
		excerpt: optionalText(record.excerpt),
		tags,
		editionDate: parseEditionDate(record, publishedAt),
		publishedAt,
		hero: parseImage(record.hero),
	};
}

export function parseArticle(value: unknown): Article {
	const record = asRecord(value, 'an article');
	const summary = parseArticleSummary(record);
	if (typeof record.doc !== 'object' || record.doc === null) {
		throw new Error(`Insights feed: article "${summary.slug}" has no body.`);
	}
	return {
		...summary,
		doc: record.doc,
		media: parseMedia(record.media),
		region: optionalText(record.region),
		metaTitle: optionalText(record.meta_title) || summary.title,
		metaDescription: optionalText(record.meta_description) || summary.excerpt,
		socialTitle: optionalText(record.social_title) || summary.title,
		socialDescription: optionalText(record.social_description) || summary.excerpt,
	};
}

async function callFeed(body: FeedRecord, fetcher: typeof fetch): Promise<FeedRecord> {
	const response = await fetcher(INSIGHTS_FEED_URL, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});
	if (!response.ok) {
		throw new Error(`Insights feed: answered ${response.status} to ${JSON.stringify(body)}.`);
	}
	return asRecord(await response.json(), 'the reply');
}

/** Every published article, newest first, as the feed orders them. */
export async function fetchArticleSummaries(fetcher: typeof fetch = fetch): Promise<ArticleSummary[]> {
	const articles: ArticleSummary[] = [];
	const seen = new Set<string>();
	let cursor: string | undefined;

	for (let page = 0; page < MAX_PAGES; page += 1) {
		const reply = await callFeed(cursor ? { action: 'list', cursor } : { action: 'list' }, fetcher);
		if (!Array.isArray(reply.items)) throw new Error('Insights feed: the list reply has no items.');

		for (const item of reply.items) {
			const article = parseArticleSummary(item);
			if (seen.has(article.slug)) {
				throw new Error(`Insights feed: "${article.slug}" was listed more than once.`);
			}
			seen.add(article.slug);
			articles.push(article);
		}

		cursor = optionalText(reply.next_cursor) || undefined;
		if (!reply.has_more || !cursor) return articles;
	}
	throw new Error(`Insights feed: the list did not end after ${MAX_PAGES} pages.`);
}

export async function fetchArticle(slug: string, fetcher: typeof fetch = fetch): Promise<Article> {
	return parseArticle(await callFeed({ action: 'get', slug }, fetcher));
}

export function articlePath(slug: string): string {
	return `${INSIGHTS_PATH}${slug}/`;
}

const EDITION_DATE_FORMAT = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Writes a YYYY-MM-DD date as "13 November 2026". */
export function formatEditionDate(editionDate: string): string {
	return EDITION_DATE_FORMAT.format(new Date(`${editionDate}T00:00:00Z`));
}
