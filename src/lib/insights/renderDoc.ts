/**
 * Turns an article body from the editorial app into HTML.
 *
 * The body arrives as a tree of blocks, not HTML. Only the blocks and text styles listed here are written out, and all
 * text is escaped, so nothing typed into an article can add a script or stray markup to the website.
 */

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
	orderedList: 'ol',
	listItem: 'li',
};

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

function renderChildren(node: DocNode): string {
	return childrenOf(node).map(renderNode).join('');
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

function renderHeading(node: DocNode): string {
	const level = Number(node.attrs?.level) || MIN_HEADING_LEVEL;
	const tagLevel = Math.min(MAX_HEADING_LEVEL, Math.max(MIN_HEADING_LEVEL, level + HEADING_OFFSET - 1));
	return `<h${tagLevel}>${renderChildren(node)}</h${tagLevel}>`;
}

function renderImage(node: DocNode): string {
	const src = safeHref(node.attrs?.src);
	if (!src?.startsWith('https://')) return '';
	const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
	return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async">`;
}

function renderNode(node: DocNode): string {
	switch (node.type) {
		case 'text':
			return renderText(node);
		case 'hardBreak':
			return '<br>';
		case 'horizontalRule':
			return '<hr>';
		case 'heading':
			return renderHeading(node);
		case 'image':
			return renderImage(node);
		default: {
			const tag = typeof node.type === 'string' ? BLOCK_TAGS[node.type] : undefined;
			const inner = renderChildren(node);
			// A block this file does not know keeps its words rather than disappearing.
			return tag ? `<${tag}>${inner}</${tag}>` : inner;
		}
	}
}

export function renderDoc(doc: unknown): string {
	return isNode(doc) ? renderChildren(doc) : '';
}
