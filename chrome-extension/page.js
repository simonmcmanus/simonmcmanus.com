// Pure helpers that turn a page into a draft link.

// Runs inside the page, so it can't use anything outside itself.
export const readPage = () => {
    const meta = (name) => {
        const tag = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
        return tag ? tag.content.trim() : '';
    };
    return {
        title: meta('og:title') || document.title.trim(),
        summary: meta('og:description') || meta('description') || meta('twitter:description'),
        author: meta('author'),
        image: meta('og:image'),
        keywords: `${meta('keywords')} ${meta('article:tag')}`,
        text: (document.querySelector('article, main') || document.body).innerText.slice(0, 40000)
    };
};

export const cleanUrl = (address) => {
    const url = new URL(address);
    [...url.searchParams.keys()]
        .filter((name) => /^(utm_.*|fbclid|gclid|mc_cid|mc_eid)$/i.test(name))
        .forEach((name) => url.searchParams.delete(name));
    return url.href;
};

export const splitTags = (value) => [...new Set(
    value.split(',').map((tag) => tag.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-')).filter(Boolean)
)];

// How often each tag has been used. Older links can hold spaces and capitals.
export const countTags = (links) => {
    const counts = new Map();
    links.forEach((link) => {
        splitTags(link.tags || '').forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    return counts;
};

const words = (text) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

// Suggests tags the site already uses, found in the page. Mentions in the title,
// description and keywords count for much more than mentions in the body.
export const suggestTags = (page, counts, limit = 8) => {
    const top = words(`${page.title} ${page.summary} ${page.keywords}`);
    const body = words(page.text);
    const mentions = (text, tag) => text.split(words(tag)).length - 1;

    return [...counts]
        .filter(([tag, used]) => used > 1 && tag.length > 1)
        .map(([tag, used]) => ({
            tag,
            used,
            score: mentions(top, tag) * 10 + Math.min(mentions(body, tag), 10)
        }))
        .filter(({ score }) => score >= 3)
        .sort((a, b) => b.score - a.score || b.used - a.used)
        .slice(0, limit)
        .map(({ tag }) => tag);
};

const sameUrl = (address) => address.trim().replace(/#.*$/, '').replace(/\/$/, '');

// The function only spots exact matches, and many saved urls end in a space.
export const findSaved = (links, address) =>
    links.find((link) => link.url && sameUrl(link.url) === sameUrl(address));
