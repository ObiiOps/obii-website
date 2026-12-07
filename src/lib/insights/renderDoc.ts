/**
 * Turns an article body from the editorial app into HTML.
 *
 * The body arrives as a tree of blocks, not HTML. Only the blocks and text styles listed here are written out, and all
 * text is escaped, so nothing typed into an article can add a script or stray markup to the website.
 */

/** A picture used in the article body, looked up by the reference the block carries. */
export interface DocMediaItem {
	url: string;
	width?: number;
	height?: number;
}

export type DocMedia = Readonly<Record<string, DocMediaItem>>;

interface DocMark {
	type?: unknown;
	attrs?: Record<string, unknown>;
}

interface DocNode {
	type?: unknown;
	text?: unknown;
	attrs?: Record<string, unknown>;
	content?: unknown;
	marks?: unknown;
}

const BLOCK_TAGS: Readonly<Record<string, string>> = {
	paragraph: 'p',
	blockquote: 'blockquote',
	bulletList: 'ul',
	listItem: 'li',
	tableRow: 'tr',
};

const CELL_TAGS: Readonly<Record<string, string>> = { tableHeader: 'th', tableCell: 'td' };
const CELL_SPANS = ['colspan', 'rowspan'] as const;
const FIGURE_LAYOUTS = ['regular', 'wide', 'full'];
const DEFAULT_FIGURE_LAYOUT = 'regular';
const BRAND_DIVIDER = 'brand';
const FIRST_LIST_NUMBER = 1;

const MARK_TAGS: Readonly<Record<string, string>> = {
	bold: 'strong',
	italic: 'em',
	underline: 'u',
	strike: 's',
	code: 'code',
};

const ALLOWED_LINK_PROTOCOLS = ['https:', 'http:', 'mailto:'];
/** The page title is the only h1, so article headings start one level down and stop at h4. */
const HEADING_OFFSET = 1;
const MIN_HEADING_LEVEL = 2;
const MAX_HEADING_LEVEL = 4;

const HTML_ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

/** Returns the address when it is a web, email or same-site link, otherwise null. */
export function safeHref(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const href = value.trim();
	if (href.startsWith('/') && !href.startsWith('//')) return href;
	try {
		return ALLOWED_LINK_PROTOCOLS.includes(new URL(href).protocol) ? href : null;
	} catch {
		return null;
	}
}

function isNode(value: unknown): value is DocNode {
	return typeof value === 'object' && value !== null;
}

function childrenOf(node: DocNode): DocNode[] {
	return Array.isArray(node.content) ? node.content.filter(isNode) : [];
}

function renderChildren(node: DocNode, media: DocMedia): string {
	return childrenOf(node)
		.map((child) => renderNode(child, media))
		.join('');
}

/** Returns the value when it is a whole number above the given floor, otherwise null. */
function wholeNumberAbove(value: unknown, floor: number): number | null {
	return typeof value === 'number' && Number.isInteger(value) && value > floor ? value : null;
}

function applyMark(html: string, mark: DocMark): string {
	if (mark.type === 'link') {
		const href = safeHref(mark.attrs?.href);
		if (!href) return html;
		const external = href.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"';
		return `<a href="${escapeHtml(href)}"${external}>${html}</a>`;
	}
	const tag = typeof mark.type === 'string' ? MARK_TAGS[mark.type] : undefined;
	return tag ? `<${tag}>${html}</${tag}>` : html;
}

function renderText(node: DocNode): string {
	const text = typeof node.text === 'string' ? escapeHtml(node.text) : '';
	const marks: DocMark[] = Array.isArray(node.marks) ? node.marks.filter(isNode) : [];
	return marks.reduce(applyMark, text);
}

function renderHeading(node: DocNode, media: DocMedia): string {
	const level = Number(node.attrs?.level) || MIN_HEADING_LEVEL;
	const tagLevel = Math.min(MAX_HEADING_LEVEL, Math.max(MIN_HEADING_LEVEL, level + HEADING_OFFSET - 1));
	return `<h${tagLevel}>${renderChildren(node, media)}</h${tagLevel}>`;
}

function renderImage(node: DocNode): string {
	const src = safeHref(node.attrs?.src);
	if (!src?.startsWith('https://')) return '';
	const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
	return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async">`;
}

/** A picture placed in the body. Dropped when its file is not among the article's published pictures. */
function renderFigure(node: DocNode, media: DocMedia): string {
	const ref = node.attrs?.mediaRef;
	const item = typeof ref === 'string' && Object.hasOwn(media, ref) ? media[ref] : undefined;
	if (!item?.url.startsWith('https://')) return '';

	const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
	const caption = typeof node.attrs?.caption === 'string' ? node.attrs.caption.trim() : '';
	const layout = FIGURE_LAYOUTS.find((name) => name === node.attrs?.layout) ?? DEFAULT_FIGURE_LAYOUT;
	const width = wholeNumberAbove(item.width, 0);
	const height = wholeNumberAbove(item.height, 0);
	const size = width && height ? ` width="${width}" height="${height}"` : '';
	const image = `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(alt)}"${size} loading="lazy" decoding="async">`;
	const figcaption = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
	return `<figure class="prose-figure" data-layout="${layout}">${image}${figcaption}</figure>`;
}

function renderCell(tag: string, node: DocNode, media: DocMedia): string {
	const spans = CELL_SPANS.map((name) => {
		const span = wholeNumberAbove(node.attrs?.[name], 1);
		return span ? ` ${name}="${span}"` : '';
	}).join('');
	return `<${tag}${spans}>${renderChildren(node, media)}</${tag}>`;
}

function renderOrderedList(node: DocNode, media: DocMedia): string {
	const start = wholeNumberAbove(node.attrs?.start, FIRST_LIST_NUMBER);
	return `<ol${start ? ` start="${start}"` : ''}>${renderChildren(node, media)}</ol>`;
}

function renderNode(node: DocNode, media: DocMedia): string {
	switch (node.type) {
		case 'text':
			return renderText(node);
		case 'hardBreak':
			return '<br>';
		case 'horizontalRule':
			return node.attrs?.variant === BRAND_DIVIDER ? '<hr class="brand">' : '<hr>';
		case 'heading':
			return renderHeading(node, media);
		case 'image':
			return renderImage(node);
		case 'obiiFigure':
			return renderFigure(node, media);
		case 'orderedList':
			return renderOrderedList(node, media);
		case 'codeBlock':
			return `<pre><code>${renderChildren(node, media)}</code></pre>`;
		case 'table':
			return `<div class="prose-table"><table><tbody>${renderChildren(node, media)}</tbody></table></div>`;
		case 'tableHeader':
		case 'tableCell':
			return renderCell(CELL_TAGS[node.type], node, media);
		default: {
			const tag = typeof node.type === 'string' ? BLOCK_TAGS[node.type] : undefined;
			const inner = renderChildren(node, media);
			// A block this file does not know keeps its words rather than disappearing.
			return tag ? `<${tag}>${inner}</${tag}>` : inner;
		}
	}
}

export function renderDoc(doc: unknown, media: DocMedia = {}): string {
	return isNode(doc) ? renderChildren(doc, media) : '';
}
