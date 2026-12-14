import type { APIRoute } from 'astro';
import { FAQS } from '../data/faqs';
import { MEMBERSHIP_PLANS } from '../data/plans';
import { fetchArticleSummaries } from '../lib/insights/feed';
import { buildLlmsTxt, type LlmsPage } from '../lib/llms';
import { SITE_SUMMARY } from '../lib/seo';

const planSummary = MEMBERSHIP_PLANS.map((plan) => `${plan.name}: ${plan.summary}`).join(' ');

/** The pages an assistant should read first, with the same descriptions the pages use themselves. */
const PAGES: readonly LlmsPage[] = [
	{
		label: 'How it works',
		path: '/how-it-works/',
		summary:
			'Find what real market experts said about the shares you follow, explore their reasoning and check the original dated interviews. You make the decisions.',
	},
	{
		label: 'Experts',
		path: '/experts/',
		summary:
			'OBII helps you find and research expert perspectives from ausbiz, follow the people you trust and check their original commentary.',
	},
	{
		label: 'Companies',
		path: '/companies/',
		summary:
			'Research what named market experts have said about the shares you follow, from BHP and CBA to your own watchlist, with the original source.',
	},
	{ label: 'Pricing', path: '/pricing/', summary: planSummary },
	{ label: 'FAQs', path: '/faqs/', summary: 'What OBII does, what is free on ausbiz, what a membership includes and how the seven-day trial works.' },
	{ label: 'Insights', path: '/insights/', summary: 'Articles and analysis from the OBII team on markets, technology and regulation.' },
	{ label: 'Contact', path: '/contact/', summary: 'Send the OBII team a question about OBII, a membership or the free trial.' },
];

export const GET: APIRoute = async ({ site }) => {
	const articles = await fetchArticleSummaries();
	const body = buildLlmsTxt({ summary: SITE_SUMMARY, pages: PAGES, faqs: FAQS, articles }, site);

	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
