// Runs the built site and its real functions on this computer, for the tests. Saved links, notes and picks go in a pretend
// store, and rebuilds and Bluesky are pretend too. Anything else that tries to leave this computer is refused, so a test can
// never post a real link or change the live site.
import { existsSync, readFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentType, resolvePath } from '../review/server.js';

const root = fileURLToPath(new URL('..', import.meta.url));
export const built = join(root, '_site');
if (!existsSync(join(built, 'index.html'))) throw new Error('No built site in _site. Run "npm run sass && npm run html" first.');

export const KEY = 'the-right-key';
const STORE = 'http://store.test';
Object.assign(process.env, {
    API_KEY: KEY,
    ANTHROPIC_API_KEY: 'not-a-key',
    BLUESKY_HANDLE: 'nobody.test',
    BLUESKY_PASSWORD: 'not-a-password',
    NETLIFY_BLOBS_CONTEXT: Buffer.from(JSON.stringify({ edgeURL: STORE, uncachedEdgeURL: STORE, token: 'none', siteID: 'site' })).toString('base64'),
});
console.log = () => {}; // the functions log everything they read

// ---- The pretend services. A function can keep the fetch it finds, so this is in place before any of them load.

const stored = new Map(); // "/site/site:netlify-json/links.json" => { body, type, etag }
let version = 0;
export const outside = { builds: 0, posts: [], refused: [] };

const answerStore = async (request) => {
    const { pathname } = new URL(request.url);
    const saved = stored.get(decodeURIComponent(pathname));
    if (request.method === 'GET') return saved ? new Response(saved.body, { headers: { etag: saved.etag } }) : new Response('', { status: 404 });
    if (request.method !== 'PUT') return new Response('', { status: 405 });
    const body = Buffer.from(await request.arrayBuffer()); // before the check, as nothing may change between that and saving
    const now = stored.get(decodeURIComponent(pathname));
    const [match, none] = [request.headers.get('if-match'), request.headers.get('if-none-match')];
    if ((match && match !== now?.etag) || (none === '*' && now)) return new Response('', { status: 412 });
    const etag = `"${version += 1}"`;
    stored.set(decodeURIComponent(pathname), { body, etag });
    return new Response('', { headers: { etag } });
};

const answerBluesky = async (request) => {
    if (request.url.endsWith('createSession')) {
        const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
        const token = `${part({ alg: 'none' })}.${part({ exp: 9999999999 })}.none`;
        return Response.json({ did: 'did:plc:nobody', handle: 'nobody.test', accessJwt: token, refreshJwt: token });
    }
    if (request.url.endsWith('createRecord')) {
        outside.posts.push((await request.json()).record.text);
        return Response.json({ uri: 'at://did:plc:nobody/app.bsky.feed.post/1', cid: 'bafyreidfayvfuwqa7qlnopdjiqrxzs6blmoeu4rujcjtnci5beludirz2a' });
    }
    return Response.json({});
};

const realFetch = globalThis.fetch;
globalThis.fetch = async (...given) => {
    const request = new Request(...given);
    const { hostname, origin } = new URL(request.url);
    if (origin === STORE) return answerStore(request.clone());
    if (hostname === '127.0.0.1') return realFetch(request);
    if (hostname === 'bsky.social') return answerBluesky(request.clone());
    outside.refused.push(request.url);
    throw new TypeError(`The tests may not reach ${request.url}`);
};

const place = (name) => `/site/site:netlify-json/${name}`;
export const store = {
    read: (name) => { const saved = stored.get(place(name)); return saved && JSON.parse(saved.body); },
    write: (name, contents) => stored.set(place(name), { body: Buffer.from(JSON.stringify(contents)), etag: `"${version += 1}"` }),
    names: () => [...stored.keys()],
    everything: () => JSON.stringify([...stored].map(([name, { etag }]) => [name, etag])),
};

export const reset = () => {
    stored.clear();
    Object.assign(outside, { builds: 0, posts: [], refused: [] });
};

// ---- The site

const functions = new Map();
for (const file of ['add-link.js', 'build.js', 'deploy-succeeded.js', 'list-links.js', 'note-picks.js', 'tags.js', 'upload-image.mjs', 'url-summary.js']) {
    functions.set(file.replace(/\.\w+$/, ''), (await import(`../__functions/${file}`)).default);
}

export const run = (name, request = new Request('http://127.0.0.1/'), deploy = 'production') => functions.get(name)(request, { deploy: { context: deploy } });

// The headers Netlify adds. The rules on the two private pages are strict enough to break them if a script is moved.
const rules = readFileSync(join(root, 'netlify.toml'), 'utf8').split(/^(?=\[\[)/m).filter((block) => block.startsWith('[[headers]]')).map((block) => ({
    under: block.match(/for = "(.*)\*"/)[1],
    headers: [...block.matchAll(/^\s+([\w-]+) = "(.*)"$/gm)].map(([, name, value]) => [name, value]),
}));
export const headersFor = (path) => Object.fromEntries(rules.filter(({ under }) => path.startsWith(under)).flatMap(({ headers }) => headers));

const answer = async (req) => {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    if (path === '/build-hook') {
        outside.builds += 1;
        return new Response('');
    }
    const name = path.match(/^\/\.netlify\/functions\/([\w-]+)$/)?.[1];
    if (functions.has(name)) {
        const chunks = await req.toArray();
        const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
        return run(name, new Request(`http://127.0.0.1${req.url}`, { method: req.method, headers: req.headers, body }));
    }
    // The drawings are only on the live site, so one picture stands in for them all.
    const file = /^\/(note|\.netlify\/images)(\/|$)/.test(path) ? join(built, 'simon-mcmanus.jpg') : await resolvePath(built, path);
    const found = file || join(built, '404.html');
    return new Response(await readFile(found), { status: file ? 200 : 404, headers: { ...headersFor(path), 'content-type': contentType(found) } });
};

export const open = async () => {
    const server = createServer(async (req, res) => {
        const response = await answer(req).catch((error) => new Response(error.stack, { status: 500 }));
        res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
    });
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    const url = `http://127.0.0.1:${server.address().port}`;
    process.env.BUILD_HOOK_URL = `${url}/build-hook`;
    return { url, close: () => { server.closeAllConnections(); server.close(); } };
};

// The address of every page in the built site.
export const everyPage = async () => (await readdir(built, { recursive: true }))
    .filter((file) => file.endsWith('.html'))
    .map((file) => encodeURI(`/${file.replace(/(^|\/)index\.html$/, '$1')}`));
