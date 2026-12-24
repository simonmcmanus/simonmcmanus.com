// Finds every link, picture, script and stylesheet in the built site that points at something on the site that isn't there.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { resolvePath } from './server.js';

export async function brokenLinks(site) {
    const files = (await readdir(site, { recursive: true })).filter((file) => file.endsWith('.html'));
    const seen = new Map();
    const broken = new Map();
    for (const file of files) {
        const html = await readFile(join(site, file), 'utf8');
        const from = new URL(file.replace(/index\.html$/, '').replaceAll('\\', '/'), 'https://site.invalid/');
        const base = new URL(html.match(/<base href="?([^">]*)/)?.[1] || '', from);
        for (const [, , quoted, bare] of html.matchAll(/<(?:a|img|script|link)\s[^>]*?(?:href|src)=(("[^"]*")|([^\s>"']+))/g)) {
            const href = (quoted ? quoted.slice(1, -1) : bare).trim().replaceAll('&amp;', '&');
            let url;
            try {
                url = new URL(href, base);
            } catch {
                continue;
            }
            // Netlify serves the drawings and smaller copies of them, so they never exist on disk.
            if (url.origin !== from.origin || /^\/(note|\.netlify)\//.test(url.pathname)) continue;
            if (!seen.has(url.pathname)) seen.set(url.pathname, Boolean(await resolvePath(site, url.pathname)));
            if (!seen.get(url.pathname)) {
                if (!broken.has(url.pathname)) broken.set(url.pathname, new Set());
                broken.get(url.pathname).add(from.pathname);
            }
        }
    }
    return [...broken].map(([target, sources]) => ({ target, linkedFrom: sources.size, examples: [...sources].slice(0, 3) })).sort((a, b) => b.linkedFrom - a.linkedFrom);
}
