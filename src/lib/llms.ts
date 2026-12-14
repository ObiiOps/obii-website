import { SITE_NAME, SITE_URL, absoluteUrl, type FaqEntry } from './seo.ts';

const INSIGHTS_PATH = '/insights/';

export interface LlmsPage {
	label: string;
	path: string;
	summary: string;
}

export interface LlmsArticle {
	slug: string;
	title: string;
	excerpt: string;
}

export interface LlmsContent {
	/** One or two plain sentences on what the site is. */
	summary: string;
	pages: readonly LlmsPage[];
	faqs: readonly FaqEntry[];
	articles: readonly LlmsArticle[];
}

function linkLine(label: string, url: string, summary: string): string {
	return `- [${label}](${url}): ${summary}`;
}

/**
 * Builds the llms.txt file: a short plain-text guide that tells AI assistants what the site is,
 * which pages matter and how the common questions are answered.
 */
export function buildLlmsTxt(content: LlmsContent, base: string | URL = SITE_URL): string {
	const pageLines = content.pages.map((page) => linkLine(page.label, absoluteUrl(page.path, base), page.summary));
	const faqBlocks = content.faqs.map((faq) => `### ${faq.question}\n\n${faq.answer}`);
	const articleLines = content.articles.map((article) =>
		linkLine(article.title, absoluteUrl(`${INSIGHTS_PATH}${article.slug}/`, base), article.excerpt),
	);

	const sections = [
		`# ${SITE_NAME}`,
		`> ${content.summary}`,
		['## Pages', ...pageLines].join('\n'),
		...(articleLines.length > 0 ? [['## Insights', ...articleLines].join('\n')] : []),
		['## Common questions', ...faqBlocks].join('\n\n'),
	];

	return `${sections.join('\n\n')}\n`;
}
