// Serves _site the way Netlify does: clean URLs, and brotli for text. Sketch note images are not in
// the repo, so those come from the live site.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.json': 'application/json',
    '.xml': 'application/xml',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.mp4': 'video/mp4',
    '.vtt': 'text/vtt; charset=utf-8',
};
const COMPRESS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.svg', '.ttf']);

export const contentType = (file) => TYPES[extname(file).toLowerCase()] || 'application/octet-stream';

const isFile = (path) => stat(path).then((s) => s.isFile(), () => false);

// The file a URL path is served from, or null. Also used by the link check.
export async function resolvePath(root, urlPath) {
    let path;
    try {
        path = normalize(decodeURIComponent(urlPath));
    } catch {
        return null;
    }
    if (path.startsWith('..')) return null;
    const base = join(root, path);
    // Netlify redirects /notes.html to /notes/ when only the folder exists.
    const folder = base.replace(/\.html$/, '');
    for (const candidate of [base, join(base, 'index.html'), `${base}.html`, join(folder, 'index.html')]) {
        if (await isFile(candidate)) return candidate;
    }
    return null;
}

const LIVE = 'https://simonmcmanus.com';
const isNoteImage = (path) => path.startsWith('/note/') || path.startsWith('/.netlify/images');

export async function serve(root) {
    const cache = new Map();
    const images = new Map();
    const server = createServer(async (req, res) => {
        if (isNoteImage(req.url)) {
            if (!images.has(req.url)) {
                images.set(req.url, fetch(LIVE + req.url).then(async (image) => {
                    if (!image.ok) throw new Error(image.status);
                    return [image.headers.get('content-type'), Buffer.from(await image.arrayBuffer())];
                }));
            }
            try {
                const [type, body] = await images.get(req.url);
                res.writeHead(200, { 'content-type': type }).end(body);
            } catch {
                images.delete(req.url);
                res.writeHead(502).end();
            }
            return;
        }
        const file = await resolvePath(root, new URL(req.url, 'http://localhost').pathname);
        if (!file) {
            res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
            return;
        }
        const ext = extname(file).toLowerCase();
        const headers = { 'content-type': contentType(file) };
        if (!cache.has(file)) {
            const raw = await readFile(file);
            cache.set(file, COMPRESS.has(ext)
                ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
                : raw);
        }
        if (COMPRESS.has(ext)) headers['content-encoding'] = 'br';
        res.writeHead(200, headers).end(cache.get(file));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
