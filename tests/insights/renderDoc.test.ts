import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderDoc, safeHref } from '../../src/lib/insights/renderDoc.ts';

const doc = (...content: unknown[]) => ({ type: 'doc', content });
const text = (value: string, marks?: unknown[]) => ({ type: 'text', text: value, marks });
const paragraph = (...content: unknown[]) => ({ type: 'paragraph', content });

describe('renderDoc', () => {
	it('renders paragraphs and bold text', () => {
		const html = renderDoc(doc(paragraph(text('Plain '), text('strong', [{ type: 'bold' }]))));
		assert.equal(html, '<p>Plain <strong>strong</strong></p>');
	});

	it('escapes markup written inside an article', () => {
		const html = renderDoc(doc(paragraph(text('<script>alert("x")</script> & more'))));
		assert.equal(html, '<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; more</p>');
	});

	it('opens outside links in a new tab without passing the opener', () => {
		const link = { type: 'link', attrs: { href: 'https://example.com/a?b=1&c=2' } };
		const html = renderDoc(doc(paragraph(text('source', [link]))));
		assert.equal(
			html,
			'<p><a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">source</a></p>',
		);
	});

	it('keeps links to this site in the same tab', () => {
		const link = { type: 'link', attrs: { href: '/pricing/' } };
		assert.equal(renderDoc(doc(paragraph(text('Pricing', [link])))), '<p><a href="/pricing/">Pricing</a></p>');
	});

	it('drops a link that would run a script and keeps its words', () => {
		const link = { type: 'link', attrs: { href: 'javascript:alert(1)' } };
		assert.equal(renderDoc(doc(paragraph(text('click', [link])))), '<p>click</p>');
	});

	it('keeps the page to one top heading by lowering article headings', () => {
		const heading = (level: number) => ({ type: 'heading', attrs: { level }, content: [text('Title')] });
		assert.equal(renderDoc(doc(heading(1), heading(2), heading(3), heading(6))), '<h2>Title</h2><h2>Title</h2><h3>Title</h3><h4>Title</h4>');
	});

	it('renders dividers, line breaks, lists and quotes', () => {
		const list = { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(text('One'))] }] };
		const quote = { type: 'blockquote', content: [paragraph(text('Said'), { type: 'hardBreak' }, text('so'))] };
		const html = renderDoc(doc({ type: 'horizontalRule' }, list, quote));
		assert.equal(html, '<hr><ul><li><p>One</p></li></ul><blockquote><p>Said<br>so</p></blockquote>');
	});

	it('renders a secure image and drops one that is not', () => {
		const image = (src: string) => ({ type: 'image', attrs: { src, alt: 'A "chart"' } });
		const html = renderDoc(doc(image('https://media.example.com/a.webp'), image('http://media.example.com/b.webp')));
		assert.equal(html, '<img src="https://media.example.com/a.webp" alt="A &quot;chart&quot;" loading="lazy" decoding="async">');
	});

	it('keeps the words of a block it does not know', () => {
		const callout = { type: 'callout', content: [paragraph(text('Still shown'))] };
		assert.equal(renderDoc(doc(callout)), '<p>Still shown</p>');
	});

	it('returns nothing for a missing or malformed document', () => {
		assert.equal(renderDoc(undefined), '');
		assert.equal(renderDoc('text'), '');
		assert.equal(renderDoc({ type: 'doc' }), '');
	});
});

describe('safeHref', () => {
	it('allows web, email and same-site addresses only', () => {
		assert.equal(safeHref('https://obii.ai/'), 'https://obii.ai/');
		assert.equal(safeHref('mailto:hello@example.com'), 'mailto:hello@example.com');
		assert.equal(safeHref('/insights/'), '/insights/');
		assert.equal(safeHref('//evil.example.com'), null);
		assert.equal(safeHref(' JavaScript:alert(1)'), null);
		assert.equal(safeHref('data:text/html,x'), null);
		assert.equal(safeHref(42), null);
	});
});
