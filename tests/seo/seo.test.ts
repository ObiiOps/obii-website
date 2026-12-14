import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildLlmsTxt } from '../../src/lib/llms.ts';
import { membershipSchema, organizationSchema } from '../../src/lib/seo.ts';

const BASE = 'https://obii.ai';

describe('organizationSchema', () => {
	it('says what OBII is and how to reach the team', () => {
		const schema = organizationSchema(BASE);

		assert.equal(typeof schema.description, 'string');
		assert.ok((schema.description as string).length > 50);
		assert.deepEqual(schema.contactPoint, {
			'@type': 'ContactPoint',
			contactType: 'customer support',
			email: 'support@obii.ai',
			url: 'https://obii.ai/contact/',
			areaServed: 'AU',
			availableLanguage: 'en',
		});
	});
});

describe('membershipSchema', () => {
	const plans = [
		{ name: 'Standard', priceAud: 49, summary: 'Core research tools.' },
		{ name: 'Pro', priceAud: 149, summary: 'Everything in Standard plus more.' },
	];

	it('lists one monthly offer in Australian dollars for each plan', () => {
		const schema = membershipSchema(plans, BASE);
		const offers = schema.offers as Record<string, unknown>[];

		assert.equal(schema['@type'], 'Product');
		assert.equal(offers.length, 2);
		assert.equal(offers[0].name, 'Standard');
		assert.equal(offers[0].price, '49.00');
		assert.equal(offers[0].priceCurrency, 'AUD');
		assert.equal(offers[1].price, '149.00');
		assert.equal(offers[0].url, 'https://obii.ai/pricing/');
	});

	it('names OBII as the brand behind the membership', () => {
		const schema = membershipSchema(plans, BASE);

		assert.deepEqual(schema.brand, { '@id': 'https://obii.ai/#organization' });
	});
});

describe('buildLlmsTxt', () => {
	const input = {
		summary: 'OBII is a paid investment research membership.',
		pages: [{ label: 'Pricing', path: '/pricing/', summary: 'Plans and the free trial.' }],
		faqs: [{ question: 'What exactly is OBII?', answer: 'A research membership.' }],
		articles: [{ slug: 'a-first-article', title: 'A first article', excerpt: 'Short summary.' }],
	};

	it('opens with the site name and a one-line summary', () => {
		const lines = buildLlmsTxt(input, BASE).split('\n');

		assert.equal(lines[0], '# OBII');
		assert.equal(lines[2], '> OBII is a paid investment research membership.');
	});

	it('links each page and article with an absolute address', () => {
		const text = buildLlmsTxt(input, BASE);

		assert.ok(text.includes('- [Pricing](https://obii.ai/pricing/): Plans and the free trial.'));
		assert.ok(text.includes('- [A first article](https://obii.ai/insights/a-first-article/): Short summary.'));
	});

	it('writes each common question with its answer', () => {
		const text = buildLlmsTxt(input, BASE);

		assert.ok(text.includes('### What exactly is OBII?\n\nA research membership.'));
	});

	it('leaves out the articles section when there are none', () => {
		const text = buildLlmsTxt({ ...input, articles: [] }, BASE);

		assert.equal(text.includes('## Insights'), false);
	});
});
