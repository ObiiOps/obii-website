import { CONTACT_PATH, SUPPORT_EMAIL } from './contact.ts';

export const SITE_NAME = 'OBII';
/** One plain sentence on what OBII is, for search engines and AI assistants. Taken from the first FAQ answer. */
export const SITE_SUMMARY =
	'OBII is a paid investment research membership built around real named expert commentary. It helps self-directed investors find views on the shares they follow, explore the available reasoning and check the original dated sources.';
const PRICING_PATH = '/pricing/';
export const SITE_URL = 'https://obii.ai';
export const SITE_LOCALE = 'en_AU';
export const THEME_COLOR = '#0a132a';
export const DEFAULT_TITLE = 'OBII | Expert investment intelligence for investors';
export const DEFAULT_DESCRIPTION =
	'Research what real market experts said about the shares you follow. Search ausbiz interviews, explore the reasoning and check the original source.';
export const DEFAULT_OG_IMAGE = { path: '/og-image.png', width: 1200, height: 630, alt: 'OBII: expert investment intelligence' };

export type JsonLd = Record<string, unknown>;

export interface FaqEntry {
	question: string;
	answer: string;
}

/** An image shown when a page is shared. `url` must be absolute. */
export interface SocialImage {
	url: string;
	alt: string;
	width?: number;
	height?: number;
}

export interface ArticleDetails {
	headline: string;
	description: string;
	path: string;
	datePublished: string;
	imageUrl?: string;
}

export interface MembershipPlan {
	name: string;
	/** Monthly price in Australian dollars. */
	priceAud: number;
	summary: string;
}

export interface Breadcrumb {
	name: string;
	path: string;
}

export function absoluteUrl(path: string, base: string | URL = SITE_URL): string {
	return new URL(path, base).href;
}

export function organizationSchema(base: string | URL = SITE_URL): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'Organization',
		'@id': absoluteUrl('/#organization', base),
		name: SITE_NAME,
		url: absoluteUrl('/', base),
		logo: absoluteUrl('/icon-512.png', base),
		description: SITE_SUMMARY,
		contactPoint: {
			'@type': 'ContactPoint',
			contactType: 'customer support',
			email: SUPPORT_EMAIL,
			url: absoluteUrl(CONTACT_PATH, base),
			areaServed: 'AU',
			availableLanguage: 'en',
		},
	};
}

/** The paid membership and its monthly plans, for the pricing page. */
export function membershipSchema(plans: readonly MembershipPlan[], base: string | URL = SITE_URL): JsonLd {
	const pricingUrl = absoluteUrl(PRICING_PATH, base);
	return {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: `${SITE_NAME} membership`,
		description: SITE_SUMMARY,
		url: pricingUrl,
		image: absoluteUrl(DEFAULT_OG_IMAGE.path, base),
		brand: { '@id': absoluteUrl('/#organization', base) },
		offers: plans.map((plan) => ({
			'@type': 'Offer',
			name: plan.name,
			description: plan.summary,
			price: plan.priceAud.toFixed(2),
			priceCurrency: 'AUD',
			url: pricingUrl,
			availability: 'https://schema.org/InStock',
		})),
	};
}

export interface VideoEntry {
	name: string;
	description: string;
	/** Site path of the poster image. */
	thumbnailPath: string;
	/** The day the video was published, as YYYY-MM-DD. */
	uploadDate: string;
	/** Running time as shown on the page, for example "34:29". */
	duration: string;
	/** Address of the embedded player. */
	embedUrl: string;
}

const RUNNING_TIME_PATTERN = /^(\d+):([0-5]\d)$/;

/** Turns a running time such as "34:29" into the form search engines read, "PT34M29S". */
export function isoDuration(duration: string): string {
	const match = RUNNING_TIME_PATTERN.exec(duration);
	if (!match) {
		throw new Error(`Not a running time in minutes and seconds: "${duration}"`);
	}

	return `PT${Number(match[1])}M${Number(match[2])}S`;
}

/** One video on a page, so search engines can list it with its poster, date and length. */
export function videoSchema(video: VideoEntry, base: string | URL = SITE_URL): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'VideoObject',
		name: video.name,
		description: video.description,
		thumbnailUrl: absoluteUrl(video.thumbnailPath, base),
		uploadDate: video.uploadDate,
		duration: isoDuration(video.duration),
		embedUrl: video.embedUrl,
		publisher: { '@id': absoluteUrl('/#organization', base) },
	};
}

export function websiteSchema(base: string | URL = SITE_URL): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		'@id': absoluteUrl('/#website', base),
		name: SITE_NAME,
		url: absoluteUrl('/', base),
		inLanguage: 'en-AU',
		publisher: { '@id': absoluteUrl('/#organization', base) },
	};
}

export function breadcrumbSchema(crumbs: readonly Breadcrumb[], base: string | URL = SITE_URL): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: crumbs.map((crumb, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: crumb.name,
			item: absoluteUrl(crumb.path, base),
		})),
	};
}

export function faqSchema(entries: readonly FaqEntry[]): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: entries.map((entry) => ({
			'@type': 'Question',
			name: entry.question,
			acceptedAnswer: { '@type': 'Answer', text: entry.answer },
		})),
	};
}

export function articleSchema(article: ArticleDetails, base: string | URL = SITE_URL): JsonLd {
	const url = absoluteUrl(article.path, base);
	const organization = { '@id': absoluteUrl('/#organization', base) };
	return {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: article.headline,
		description: article.description,
		datePublished: article.datePublished,
		inLanguage: 'en-AU',
		url,
		mainEntityOfPage: url,
		...(article.imageUrl ? { image: article.imageUrl } : {}),
		author: organization,
		publisher: organization,
	};
}
