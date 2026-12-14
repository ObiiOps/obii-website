import type { MembershipPlan } from '../lib/seo.ts';

/**
 * The two monthly plans, as described on the pricing page. Prices are in Australian dollars before GST.
 * Keep these in step with src/pages/pricing.astro when a price or plan changes.
 */
export const MEMBERSHIP_PLANS: readonly MembershipPlan[] = [
	{
		name: 'Standard',
		priceAud: 49,
		summary:
			'A$49 per month plus GST, after a 7-day free trial with no credit card. For investors following a focused set of companies and experts.',
	},
	{
		name: 'Pro',
		priceAud: 149,
		summary:
			'A$149 per month plus GST, after a 7-day free trial with no credit card. For investors following more companies, more experts and deeper research.',
	},
];
